import { extendTailwindMerge } from "tailwind-merge";

/**
 * Meel-aware Tailwind class merge.
 *
 * The Meel type scale lives in custom `fontSize` tokens (h0–h4, body, small,
 * tiny). Stock tailwind-merge only recognises stock font sizes, so it
 * classifies `text-small` as a *text color* — and then silently strips the
 * real color class (`text-paper-card`, `text-ink`…) that Button variants
 * set, leaving buttons to inherit whatever ink surrounds them. Registering
 * the scale as font-size keeps colors and sizes in separate groups.
 */
export const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["h0", "h1", "h2", "h3", "h4", "body", "small", "tiny"] }],
    },
  },
});
