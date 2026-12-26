export default function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900">
        {title}
      </h2>
      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}
