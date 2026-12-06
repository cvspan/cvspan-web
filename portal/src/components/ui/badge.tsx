import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/tone";

export const toneClasses: Record<Tone, string> = {
  neutral: "bg-raised text-secondary border-line",
  accent: "bg-accent-soft text-accent border-transparent",
  success: "bg-success-surface text-success-text border-success-border",
  warning: "bg-warning-surface text-warning-text border-warning-border",
  error: "bg-error-surface text-error-text border-error-border",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        /* 12px medium in a 22px pill: compact like GitHub labels, still comfortably readable. */
        "inline-flex h-5.5 items-center gap-1 rounded-full border px-2 text-caption font-medium whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
