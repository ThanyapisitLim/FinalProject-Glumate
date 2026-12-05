import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatView } from "./chat-view";

export const metadata: Metadata = { title: "คุยกับคุณหมอ" };

export default function ChatPage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <ChatView />
      </Suspense>
    </main>
  );
}
