"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Loader2 } from "lucide-react";

/**
 * Meel buttons — reference classes: .btn.pri (honey "go"), .btn.dark,
 * .btn.out (outline), .btn.ghost, with a .sm size.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-field font-bold tracking-wide transition-all disabled:pointer-events-none disabled:opacity-50 active:translate-y-px whitespace-nowrap",
  {
    variants: {
      variant: {
        pri: "bg-honey-400 text-ink shadow-card hover:bg-honey-300",
        dark: "bg-ink text-paper-card hover:bg-ink-soft",
        out: "border border-stone-dark bg-paper-card text-ink hover:border-ink hover:bg-white",
        ghost: "text-ink hover:bg-stone-chip",
        danger: "bg-meel-rose text-white hover:brightness-95",
        violet: "bg-meel-violet text-white hover:brightness-95",
        /* Legacy aliases — older screens pass these names; they render the
         * same Meel language so no call site had to change. */
        primary: "bg-honey-400 text-ink shadow-card hover:bg-honey-300",
        accent: "bg-honey-400 text-ink shadow-card hover:bg-honey-300",
        secondary: "border border-stone-dark bg-stone-chip text-ink hover:border-ink hover:bg-white",
        outline: "border border-stone-dark bg-paper-card text-ink hover:border-ink hover:bg-white",
        neutral: "border border-stone-dark bg-paper-card text-ink-soft hover:border-ink hover:text-ink",
        info: "bg-meel-sky text-white hover:brightness-95",
        success: "bg-meel-emerald text-white hover:brightness-95",
        warning: "bg-honey-400 text-ink hover:bg-honey-300",
        error: "bg-meel-rose text-white hover:brightness-95",
      },
      size: {
        sm: "h-9 px-3.5 text-small",
        md: "h-11 px-5 text-body",
        lg: "h-[52px] px-6 text-[15px]",
        icon: "h-10 w-10",
      },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "pri", size: "md", block: false },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      className={twMerge(clsx(buttonVariants({ variant, size, block }), className))}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";
