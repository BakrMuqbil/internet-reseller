import type { ReactNode } from "react";

export type IconName =
  | "delivery"
  | "check"
  | "clock"
  | "money"
  | "search"
  | "plus"
  | "trash"
  | "close";

export default function Icon({ name }: { name: IconName }) {
  const svgProps = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<IconName, ReactNode> = {
    delivery: (
      <>
        <path d="M3 7h13v11H3z" />
        <path d="M16 11h3l2 3v4h-5z" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="18.5" cy="18" r="1.5" />
        <path d="M6 10h7M6 13h5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    money: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M6 9h.01M18 15h.01" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
    ),
    close: <path d="M18 6 6 18M6 6l12 12" />,
  };

  return <svg {...svgProps}>{paths[name]}</svg>;
}
