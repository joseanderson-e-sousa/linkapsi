"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { ComponentProps } from "react";
import { Input } from "./fields";
import { IconButton } from "./button";

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <Input {...props} type={visible ? "text" : "password"} className={`pr-14 ${props.className ?? ""}`} />
    <IconButton type="button" variant="ghost" disabled={props.disabled} aria-label={visible ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visible} aria-controls={props.id}
      onClick={() => setVisible(!visible)} className="absolute top-0.5 right-0.5">
      {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
    </IconButton>
  </div>;
}
