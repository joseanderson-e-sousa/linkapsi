import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`rounded-lk-lg border border-border bg-surface p-6 shadow-lk-sm ${className}`} />;
}
export function Alert({ children, tone = "error", id }: { children: ReactNode; tone?: "error" | "success" | "info"; id?: string }) {
  const Icon = tone === "error" ? CircleAlert : tone === "success" ? CircleCheck : Info;
  const colors = { error: "bg-error-background text-error", success: "bg-success-background text-success", info: "bg-info-background text-info" };
  return <div id={id} role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-3 rounded-lk-control p-4 text-sm leading-6 ${colors[tone]}`}>
    <Icon size={20} aria-hidden="true" className="mt-0.5" /><div className="min-w-0">{children}</div>
  </div>;
}
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" }) {
  return <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${tone === "success" ? "bg-success-background text-success" : "bg-brand-50 text-primary"}`}>{children}</span>;
}
