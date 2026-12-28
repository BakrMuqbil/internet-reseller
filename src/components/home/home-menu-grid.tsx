import Link from 'next/link';
import HomeIcon from '@/components/home/home-icon';
import { navigationItems } from '@/components/layout/navigation-items';


export default function HomeMenuGrid() {
  return (
    <section
      aria-label="أقسام النظام"
      className="grid grid-cols-2 gap-3.5"
    >
      {navigationItems.map((item, index) => (
        <Link
          key={item.href}
          href={item.href}
          className={`group relative isolate flex min-h-[154px] flex-col items-center justify-center overflow-hidden rounded-[22px] border border-[#E5EAF2] bg-white px-3 py-5 text-center shadow-[0_3px_12px_rgba(31,52,86,0.045)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#C5D5F2] hover:shadow-[0_10px_26px_rgba(40,100,216,0.11)] active:scale-[0.97] active:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2864D8] focus-visible:ring-offset-2 ${
            index === navigationItems.length - 1
              ? 'col-span-2 mx-auto w-[calc(50%-0.4375rem)]'
              : ''
          }`}
        >
          {/* لمسة زخرفية خفيفة */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 -z-10 h-24 w-24 rounded-full bg-[#EDF3FF] opacity-70 transition-transform duration-500 group-hover:scale-150"
          />

          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-8 -z-10 h-24 w-24 rounded-full bg-[#F5F8FE] transition-transform duration-500 group-hover:scale-125"
          />

          {/* أيقونة القسم */}
          <span className="relative mb-3 flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[18px] border border-[#E4ECFC] bg-[#EDF3FF] text-[#2864D8] shadow-[0_3px_8px_rgba(40,100,216,0.06)] transition-all duration-300 group-hover:scale-110 group-hover:border-[#2864D8] group-hover:bg-[#2864D8] group-hover:text-white group-hover:shadow-[0_6px_14px_rgba(40,100,216,0.22)]">
            <HomeIcon name={item.homeIcon} />
          </span>

          {/* اسم القسم */}
          <span className="relative text-[14px] font-extrabold tracking-tight text-[#1E293B] transition-colors duration-200 group-hover:text-[#2864D8]">
            {item.label}
          </span>

          {/* وصف القسم */}
          <span className="relative mt-1.5 text-[10px] font-medium leading-5 text-[#8793A5]">
            {item.description}
          </span>

          {/* مؤشر تفاعلي */}
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-1/2 h-[3px] w-0 -translate-x-1/2 rounded-full bg-[#2864D8] transition-all duration-300 group-hover:w-1/3"
          />
        </Link>
      ))}
    </section>
  );
};
