import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeView } from "./home-view";

export const metadata: Metadata = { title: "หน้าหลัก" };

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={<HomeSkeleton />}>
        <HomeView />
      </Suspense>
    </main>
  );
}

function HomeSkeleton() {
  return (
    <div aria-hidden="true" className="animate-shimmer">
      <div className="h-[210px] rounded-b-[28px] bg-primary-surface md:h-[296px] md:rounded-b-[36px]" />
      <div className="mx-auto -mt-[50px] w-full max-w-[680px] px-4 md:-mt-[68px] md:px-8 lg:max-w-[1040px]">
        <div className="h-[300px] rounded-[30px] bg-surface shadow-card md:h-[400px] md:rounded-[36px] lg:w-[55%]" />
      </div>
    </div>
  );
}
