import Link from "next/link";
import HomeIcon from "@/components/home/home-icon";
import { navigationItems } from "@/components/layout/navigation-items";

export default function HomeMenuGrid() {
  return (
    <section className="grid grid-cols-2 gap-3.5">
      {navigationItems.map((item, index) => (
        <Link
          key={item.href}
          href={item.href}
          className={`group flex min-h-[166px] flex-col items-center justify-center rounded-2xl border border-[#E5EAF2] bg-white px-3 py-5 text-center shadow-[0_3px_12px_rgba(31,52,86,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#B8CCF5] hover:shadow-[0_8px_22px_rgba(31,75,145,0.10)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2864D8] focus-visible:ring-offset-2 ${
            index === navigationItems.length - 1
              ? "col-span-2 mx-auto w-[calc(50%-0.4375rem)]"
              : ""
          }`}
        >
          <span className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#EDF3FF] text-[#2864D8] transition-colors duration-200 group-hover:bg-[#2864D8] group-hover:text-white">
            <HomeIcon name={item.homeIcon} />
          </span>

          <span className="text-[15px] font-bold text-[#1E293B]">
            {item.label}
          </span>

          <span className="mt-2 text-[11px] leading-5 text-[#8793A5]">
            {item.description}
          </span>
        </Link>
      ))}
    </section>
  );
}
