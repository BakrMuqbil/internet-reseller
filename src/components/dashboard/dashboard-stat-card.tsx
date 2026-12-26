import Link from "next/link";

interface DashboardStatCardProps {
  title: string;
  value: string;
  description: string;
  icon: string;
  theme: string;
  href?: string;
}

export default function DashboardStatCard({
  title,
  value,
  description,
  icon,
  theme,
  href,
}: DashboardStatCardProps) {
  const content = (
    <div className="group relative h-full overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${theme}`}>
          {icon}
        </div>
      </div>

      <div className="absolute bottom-0 right-0 h-1 w-0 bg-blue-600 transition-all duration-300 group-hover:w-full" />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}
