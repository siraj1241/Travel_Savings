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

/** Meel avatar — warm deterministic tints drawn from the palette. */
export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- avatars may be data: URLs or remote CDN images
      <img
        src={src}
        alt={name}
        className={clsx("shrink-0 rounded-full object-cover ring-2 ring-paper-card", dims[size], className)}
      />
    );
  }
  const palette = [
    "bg-honey-200 text-honey-900",
    "bg-meel-violetSoft text-[#5b3bbf]",
    "bg-meel-emeraldSoft text-[#0b6b4f]",
    "bg-meel-roseSoft text-[#a33]",
    "bg-meel-skySoft text-[#1d4f91]",
  ];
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
