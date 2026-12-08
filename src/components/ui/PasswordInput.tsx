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
  {
    leftIcon,
    containerClassName = "",
    className = "bg-[#0E0E12] border-white/12 focus:border-[#E2C275] py-3",
    ...props
  },
  ref
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative flex items-center w-full ${containerClassName}`}>
      {leftIcon && (
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500 flex items-center justify-center">
          {leftIcon}
        </span>
      )}

      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className={`w-full border rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors ${
          leftIcon ? "pl-10" : "pl-4"
        } pr-11 ${className}`}
        {...props}
      />

      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#E2C275] transition-colors flex items-center justify-center cursor-pointer"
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
