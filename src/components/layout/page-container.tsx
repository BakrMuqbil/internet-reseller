import type { ReactNode } from "react";

export default function PageContainer({ children }: { children: ReactNode }) {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-5 text-[#17243B] sm:px-6 sm:pt-6">
      {children}
    </main>
  );
}
