"use client";

import { useEffect, useState, type ReactNode } from "react";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon: ReactNode;
  inputClassName: string;
  className?: string;
  debounceMs?: number;
}

/** يبقي الكتابة فورية ويؤخر تحديث الفلاتر لتقليل الاستعلامات المتتابعة. */
export default function SearchInput({
  value,
  onChange,
  placeholder,
  icon,
  inputClassName,
  className = "",
  debounceMs = 300,
}: SearchInputProps) {
  const [draft, setDraft] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => onChange(draft), debounceMs);
    return () => window.clearTimeout(timer);
  }, [draft, value, onChange, debounceMs]);

  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
      <input
        type="search"
        aria-label={placeholder}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={`${inputClassName} pr-11`}
      />
    </div>
  );
}
