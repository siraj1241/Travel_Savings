/**
 * Generates the /download-app QR asset (public/images/app-qr.svg) pointing
 * at the site's own download page. Run once after deploy URL changes:
 *   node scripts/gen-app-qr.mjs [url]
 * Falls back to the production domain when no url argument is given.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import qrcode from "qrcode";

const url = process.argv[2] ?? "https://travel-savings.vercel.app/download-app";
mkdirSync("public/images", { recursive: true });

// toString(..., "svg") renders an SVG string (the lib's toSVG alias).
const svg = await qrcode.toString(url, {
  type: "svg",
  errorCorrectionLevel: "M",
  margin: 2,
  width: 320,
  color: { dark: "#22262d", light: "#ffffff" },
});

writeFileSync("public/images/app-qr.svg", svg, "utf8");
console.log(`QR written for ${url}`);
