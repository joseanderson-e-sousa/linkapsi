import type { ComponentProps } from "react";

export function Label({ className = "", ...props }: ComponentProps<"label">) {
  return <label {...props} className={`grid gap-2 text-sm font-medium ${className}`} />;
}
export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input {...props} className={`lk-control ${className}`} />;
}
export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={`lk-control min-h-28 resize-y ${className}`} />;
}
