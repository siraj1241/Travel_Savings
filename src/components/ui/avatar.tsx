"use client";

import { clsx } from "clsx";
import { initials } from "@/lib/format";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const dims = { sm: "h-8 w-8 text-[11px]", md: "h-10 w-10 text-xs", lg: "h-12 w-12 text-sm", xl: "h-20 w-20 text-xl" };

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- avatars may be data: URLs or remote CDN images
      <img
        src={src}
        alt={name}
        className={clsx("shrink-0 rounded-full object-cover ring-2 ring-white", dims[size], className)}
      />
    );
  }
  const palette = ["bg-brand-100 text-brand-700", "bg-accent-100 text-accent-700", "bg-emerald-100 text-emerald-700", "bg-rose-100 text-rose-700", "bg-violet-100 text-violet-700"];
  const hue = palette[name.charCodeAt(0) % palette.length];
  return (
    <span
      aria-hidden
      className={clsx("flex shrink-0 items-center justify-center rounded-full font-bold", dims[size], hue, className)}
    >
      {initials(name)}
    </span>
  );
}
