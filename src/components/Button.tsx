import type { ButtonHTMLAttributes, ReactNode } from "react";

/* ── Types ───────────────────────────────────────────────── */
export type ButtonVariant = "orange" | "blue" | "green" | "black";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  /** Render as full-width block */
  fullWidth?: boolean;
}

/* ── Style maps ─────────────────────────────────────────── */
const variantStyles: Record<ButtonVariant, string> = {
  orange: "bg-[#ef542b] text-black hover:brightness-95",
  blue: "bg-[#5979da] text-black hover:brightness-95",
  green: "bg-[#91bc79] text-black hover:brightness-95",
  black: "bg-[#0b0b0b] text-white hover:bg-[#333333]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-7 px-3 py-1 text-xs",
  md: "min-h-9 px-5 py-2 text-[0.8125rem]",
  lg: "min-h-11 px-8 py-3 text-[0.9375rem]",
};

/* ── Component ──────────────────────────────────────────── */
export default function Button({
  variant = "orange",
  size = "md",
  fullWidth = false,
  children,
  className = "",
  disabled,
  type = "button",
  style,
  ...rest
}: ButtonProps) {
  const classes = [
    "inline-flex min-h-6 min-w-6 items-center justify-center gap-2 rounded-[5px] border-2 border-black font-[var(--font-system)] font-bold whitespace-nowrap select-none transition-[background-color,border-color,transform,opacity] duration-[120ms] ease-in-out active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-[0.45]",
    sizeStyles[size],
    variantStyles[variant],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      style={style}
      {...rest}
    >
      {children}
    </button>
  );
}
