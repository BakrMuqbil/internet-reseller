import { formatLocalDate, type DateVariant } from "@/lib/utils/format";

export default function DateDisplay({ value, variant, empty }: { value: string; variant?: DateVariant; empty?: string }) {
  return <>{formatLocalDate(value, variant, empty)}</>;
}
