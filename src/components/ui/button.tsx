import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
const variants: Record<Variant, string> = {
  primary: "border-transparent bg-primary text-white hover:bg-primary-hover active:bg-primary-pressed",
  secondary: "border-transparent bg-brand-50 text-primary hover:bg-brand-100 active:bg-brand-200",
  outline: "border-primary bg-surface text-primary hover:bg-brand-50 active:bg-brand-100",
  ghost: "border-transparent text-text-secondary hover:bg-surface-muted active:bg-brand-100",
  destructive: "border-transparent bg-error text-white hover:brightness-90 active:brightness-75",
};
export function buttonClasses(variant: Variant = "primary", size: "small" | "medium" | "large" = "medium") {
  return `inline-flex items-center justify-center gap-2 rounded-lk-control border px-4 text-sm font-semibold leading-5 transition-colors duration-[var(--lk-motion-state)] disabled:pointer-events-none disabled:opacity-50 ${size === "large" ? "min-h-[52px] py-3" : size === "small" ? "min-h-9 py-2" : "min-h-11 py-2.5"} ${variants[variant]}`;
}
type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: "small" | "medium" | "large"; loading?: boolean };
export function Button({ variant, size, loading, disabled, className = "", children, ...props }: ButtonProps) {
  return <button {...props} disabled={disabled || loading} aria-busy={loading || undefined} className={`${buttonClasses(variant, size)} ${className}`}>
    {loading && <LoaderCircle aria-hidden="true" size={16} className="animate-spin motion-reduce:animate-none" />}{children}
  </button>;
}
export function IconButton({ "aria-label": label, className = "", ...props }: ButtonProps & { "aria-label": string }) {
  return <Button {...props} aria-label={label} className={`size-11 shrink-0 p-0 ${className}`} />;
}
export function ButtonLink({ variant, size, className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: "small" | "medium" | "large" }) {
  return <Link {...props} className={`${buttonClasses(variant, size)} ${className}`} />;
}
