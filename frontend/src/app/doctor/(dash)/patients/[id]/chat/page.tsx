import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatView } from "./chat-view";

export const metadata: Metadata = { title: "สนทนา" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/chat">) {
  return (
    <Suspense fallback={null}>
      <ChatView params={params} />
    </Suspense>
  );
}
