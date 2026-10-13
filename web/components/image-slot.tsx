import fs from "node:fs";
import path from "node:path";
import React from "react";

/*
 * Image slots for the /reference pages. Images are optional and arrive
 * separately in web/public/reference/ (generated elsewhere — never here):
 *
 *   /reference/<element>.webp                   element hero
 *   /reference/sem-data-visualizer-<slot>.webp  one per visualizer box
 *
 * .webp, .png and .jpg are accepted. The check runs at BUILD time (every
 * reference page is force-static), so a missing image never reaches the
 * browser as a 404: the slot renders the CSS fallback (the landing's grid
 * and accent glow) at the same size, and the layout does not move when the
 * image later lands — a rebuild picks it up.
 */
const EXTS = [".webp", ".png", ".jpg"];
const DIR = path.join(process.cwd(), "public", "reference");

export function referenceImage(name: string): string | null {
  for (const ext of EXTS) {
    if (fs.existsSync(path.join(DIR, name + ext))) return `/reference/${name}${ext}`;
  }
  return null;
}

export function ImageSlot({
  name,
  label,
  className = "",
  children,
}: {
  /** Basename under /reference/, without extension. */
  name: string;
  /** Accessible description when the image exists. */
  label: string;
  className?: string;
  /** Fallback content drawn over the CSS background. */
  children?: React.ReactNode;
}) {
  const src = referenceImage(name);
  return (
    <div
      className={`ref-slot ${src ? "has-image" : "is-fallback"} ${className}`}
      data-slot={name}
      role={src ? "img" : undefined}
      aria-label={src ? label : undefined}
      style={src ? { backgroundImage: `url(${src})` } : undefined}
    >
      {src ? null : children}
    </div>
  );
}
