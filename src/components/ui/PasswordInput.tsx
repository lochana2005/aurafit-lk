"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  leftIcon?: React.ReactNode;
  containerClassName?: string;
}

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(function PasswordInput(
  { leftIcon, containerClassName = "", className = "", ...props },
  ref
) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className={`flex items-center w-full h-12 rounded-xl bg-[#09090B] border border-white/15 px-3.5 focus-within:border-[#E2C275] focus-within:ring-2 focus-within:ring-[#E2C275]/15 transition-all ${containerClassName} ${className}`}
    >
      {leftIcon && (
        <span className="text-zinc-500 shrink-0 mr-3 flex items-center">
          {leftIcon}
        </span>
      )}

      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className="flex-1 min-w-0 h-full bg-transparent !border-0 !outline-none !ring-0 !shadow-none text-sm text-white placeholder:text-zinc-500 p-0"
        {...props}
      />

      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="shrink-0 ml-2 p-1.5 !bg-transparent !border-0 !shadow-none text-zinc-400 hover:text-[#E2C275] focus:outline-none transition-colors flex items-center justify-center cursor-pointer"
      >
        {visible ? (
          <EyeOff className="w-4 h-4" />
        ) : (
          <Eye className="w-4 h-4" />
        )}
      </button>
    </div>
  );
});

export default PasswordInput;
