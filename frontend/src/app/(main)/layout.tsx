import { AppNav } from "@/components/bottom-nav";
import { SaveToast } from "@/components/save-toast";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppNav />
      <SaveToast />
      {/* Clear the floating tab bar on phones/iPad portrait; clear the sidebar on iPad landscape. */}
      <div className="flex flex-1 flex-col bg-linear-to-b from-bg to-tint-1 pb-[calc(120px+env(safe-area-inset-bottom))] md:pb-[calc(136px+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-[248px] land:pb-8 land:pl-[calc(84px+env(safe-area-inset-left))]">
        {children}
      </div>
    </>
  );
}
