/** One review level (1–4) as a coloured badge. A judgement of one answer, never of reading activity. */
import type { ReviewLevel } from "@/lib/domain";
import { useMessages } from "@/lib/messages";

const TONE: Record<ReviewLevel, string> = {
  1: "bg-red-100 text-red-700 border-red-200",
  2: "bg-orange-100 text-orange-700 border-orange-200",
  3: "bg-green-100 text-green-700 border-green-200",
  4: "bg-violet-100 text-violet-700 border-violet-200",
};

export function LevelBadge({ level }: { level: ReviewLevel }) {
  const m = useMessages().siraj.questions;
  return <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${TONE[level]}`}>{m.level[level]}</span>;
}

export function LevelPicker({ value, onChange, disabled }: { value: ReviewLevel | null; onChange: (level: ReviewLevel) => void; disabled?: boolean }) {
  const m = useMessages().siraj.questions;
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {([1, 2, 3, 4] as const).map((level) => (
        <button
          key={level}
          type="button"
          role="radio"
          aria-checked={value === level}
          disabled={disabled}
          onClick={() => onChange(level)}
          className={`rounded-full border px-3 py-1 text-xs font-bold transition-all disabled:opacity-50 ${
            value === level ? `${TONE[level]} ring-2 ring-offset-1 ring-current` : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
          }`}
        >
          {m.level[level]}
        </button>
      ))}
    </div>
  );
}
