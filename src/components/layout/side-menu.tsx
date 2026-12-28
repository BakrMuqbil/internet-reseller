import Link from 'next/link';
import MenuIcon from '@/components/layout/menu-icon';
import { navigationItems } from '@/components/layout/navigation-items';


interface SideMenuProps {
  menuOpen: boolean;
  onClose: () => void;
  isActive: (href: string) => boolean;
}

export default function SideMenu({ menuOpen, onClose, isActive }: SideMenuProps) {
  return (
    <>
      {/* القائمة الجانبية */}
      <aside
        id="app-side-menu"
        data-side-menu
        aria-label="القائمة الرئيسية"
        className={`fixed left-0 top-0 z-[60] flex h-full w-[300px] max-w-[88vw] flex-col overflow-hidden border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        {/* رأس القائمة */}
        <div className="relative overflow-hidden bg-[#101B32] px-5 pb-6 pt-8 text-white">
          <div className="pointer-events-none absolute -left-12 -top-16 h-40 w-40 rounded-full bg-blue-500/10 blur-2xl" />

          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/15 text-2xl font-bold text-blue-300">
                ◈
              </div>

              <div>
                <h2 className="text-base font-extrabold">
                  مدير موزعي الإنترنت
                </h2>
                <p className="mt-1 text-[11px] text-slate-400">
                  نظام إدارة نقاط البيع والتوزيع
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-xl text-white transition hover:bg-white/20"
            >
              ×
            </button>
          </div>

          <div className="relative mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
            <span className="text-xs font-medium text-slate-300">
              النظام جاهز للعمل
            </span>
          </div>
        </div>

        {/* عنوان الأقسام */}
        <div className="px-5 pb-2 pt-5">
          <p className="text-[11px] font-bold tracking-wide text-slate-400">
            الأقسام الرئيسية
          </p>
        </div>

        {/* روابط التنقل */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4 pt-2">
          {navigationItems.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={menuOpen ? 0 : -1}
                onClick={onClose}
                className={`group relative flex min-h-[50px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-[#EAF1FF] text-[#2864D8]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#2864D8]'
                }`}
              >
                {active && (
                  <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-l-full bg-[#2864D8]" />
                )}

                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                    active
                      ? 'bg-[#2864D8] text-white shadow-md shadow-blue-600/20'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600'
                  }`}
                >
                  <MenuIcon name={item.icon} />
                </span>

                <span className="flex-1">{item.label}</span>

                {active && (
                  <span className="h-2 w-2 rounded-full bg-[#2864D8]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* تذييل القائمة */}
        <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-4">
          <p className="text-center text-xs font-semibold text-slate-500">
            مدير موزعي الإنترنت
          </p>
          <p className="mt-1 text-center text-[10px] text-slate-400">
            نظام إدارة نقاط البيع والتوزيع
          </p>
        </div>
      </aside>
    </>
  );
};
