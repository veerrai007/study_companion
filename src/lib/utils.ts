import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Sanitizes a user-supplied filename to prevent path traversal attacks.
 * Strips directory separators, null bytes, and double-dots that could
 * allow a file to escape the intended upload directory.
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/[/\\]/g, "_")        // strip path separators
    .replace(/\.\./g, "_")         // strip ../ traversal sequences
    .replace(/\0/g, "")            // strip null bytes
    .replace(/[^\w\s.\-]/g, "_")   // only allow safe characters
    .trim();
}
