"use client";

/**
 * Chat with the doctor, from /api/messages. Memory only, like auth.ts.
 */
import { use, useEffect, useSyncExternalStore } from "react";
import { getMessages, markMessagesRead, sendMessage, type ApiMessage } from "./api";
import { dataUrlToBlob } from "./image";

export type ChatMessage =
  | {
      id: string;
      sender: "patient";
      /** ISO timestamp */
      at: string;
      subject: string;
      body: string;
      /** image URLs */
      photos: string[];
      /** when the doctor read it */
      readAt: string | null;
    }
  | {
      id: string;
      sender: "doctor";
      at: string;
      subject: string;
      body: string;
      /** image URLs */
      photos: string[];
      readAt: string | null;
    }
  | {
      id: string;
      sender: "system";
      kind: "med_update";
      at: string;
      prescriptionId: string;
      /** e.g. "Humulin N ก่อนนอน" */
      title: string;
      dose: number;
      /** other insulins in the same prescription */
      more: number;
    };

export type Doctor = { name: string; initials: string };
export type Chat = {
  doctor: Doctor;
  /** oldest first */
  messages: ChatMessage[];
  /** the doctor wrote something the patient hasn't opened yet */
  unread: boolean;
};

let chat: Chat | undefined;
let loading: Promise<void> | undefined;
/** Bumped by every local change, so a slower refresh can't overwrite it. */
let version = 0;
const listeners = new Set<() => void>();

const unreadIn = (messages: ChatMessage[]) => messages.some((m) => m.sender === "doctor" && !m.readAt);

function set(doctor: Doctor, messages: ChatMessage[]) {
  chat = { doctor, messages, unread: unreadIn(messages) };
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function fromApi(m: ApiMessage): ChatMessage | null {
  if (m.sender === "patient") {
    const photos = m.photos.map((id) => `/api/messages/attachments/${id}`);
    return { id: m.id, sender: "patient", at: m.at, subject: m.subject, body: m.body, photos, readAt: m.readAt };
  }
  if (m.sender === "doctor") {
    const photos = m.photos.map((id) => `/api/messages/attachments/${id}`);
    return { id: m.id, sender: "doctor", at: m.at, subject: m.subject, body: m.body, photos, readAt: m.readAt };
  }
  if (m.kind === "med_update" && m.prescriptionId && m.medication) {
    const { insulin, injectTime, doseUnits, count } = m.medication;
    return {
      id: m.id,
      sender: "system",
      kind: "med_update",
      at: m.at,
      prescriptionId: m.prescriptionId,
      title: `${insulin} ${injectTime}`,
      dose: Number(doseUnits),
      more: count - 1,
    };
  }
  // test_reminder: reminders to check glucose don't belong in the chat with the doctor.
  return null;
}

async function fetchChat() {
  const before = version;
  const data = await getMessages();
  if (version !== before) return;
  set(
    data.doctor ?? { name: "", initials: "" },
    data.messages.map(fromApi).filter((m) => m !== null),
  );
}

function load() {
  if (!loading) {
    loading = fetchChat();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshChat();
    });
  }
  return loading;
}

/** Lets error.tsx try again after a failed first load. */
export function resetChatLoad() {
  if (!chat) loading = undefined;
}

/** Picks up new replies. Keeps what is on screen when the backend can't be reached. */
export async function refreshChat() {
  if (!chat) return;
  await fetchChat().catch(() => {});
}

/** Suspends until loaded and checks for new replies on every visit. Call after `useRequirePatient()`. */
export function useChat(): Chat {
  use(load());
  const current = useSyncExternalStore(
    subscribe,
    () => chat,
    () => undefined,
  );

  useEffect(() => {
    refreshChat();
  }, []);

  if (!current) throw new Error("chat not loaded");
  return current;
}

/** For the tab bar: never suspends, and stays false until a screen has loaded the chat. */
export function useChatUnread() {
  const current = useSyncExternalStore(
    subscribe,
    () => chat,
    () => undefined,
  );
  return !!current?.unread;
}

/** The patient opened the chat: the doctor's replies count as read. */
export async function markChatRead() {
  if (!chat?.unread) return;
  const at = new Date().toISOString();
  set(
    chat.doctor,
    chat.messages.map((m) => (m.sender === "doctor" && !m.readAt ? { ...m, readAt: at } : m)),
  );
  // If this fails the next refresh shows the dot again, and opening the chat retries.
  await markMessagesRead().catch(() => {});
}

/** `photos` are JPEG data URLs. Throws ApiError; nothing is saved then. */
export async function sendChatMessage(input: { subject: string; body: string; photos: string[] }) {
  const form = new FormData();
  form.append("subject", input.subject);
  form.append("body", input.body);
  for (const [i, dataUrl] of input.photos.entries()) {
    form.append("photo", dataUrlToBlob(dataUrl), `photo-${i + 1}.jpg`);
  }
  const saved = fromApi(await sendMessage(form));
  if (chat && saved) set(chat.doctor, [...chat.messages, saved]);
}
