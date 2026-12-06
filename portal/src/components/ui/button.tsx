import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "destructive";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-on-accent hover:bg-brand-hover border-transparent shadow-card",
  secondary: "bg-card text-primary border-line-strong hover:bg-raised shadow-card",
  ghost: "bg-transparent text-secondary border-transparent hover:bg-raised hover:text-primary",
  /** Matches the Destructive variant in the CVSpan design system. */
  destructive:
    "bg-error-surface text-error-text border-error-border hover:bg-error-border hover:text-on-accent",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-2.5 gap-1.5 text-body",
  md: "h-9 px-3.5 gap-2 text-body",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
