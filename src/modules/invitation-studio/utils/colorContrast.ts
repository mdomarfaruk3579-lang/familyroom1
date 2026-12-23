/**
 * Lightweight luminance & contrast helpers shared across Invitation Studio.
 * Ensures text overlaid on dynamic accent/background colors is always crisp and legible.
 */

export function getHexLuminance(hex?: string): number {
  if (!hex) return 1;
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return 1;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return 1;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function isDarkHex(hex?: string): boolean {
  return getHexLuminance(hex) < 0.52;
}

export function getContrastTextColor(bgHex?: string, lightText = '#FFFFFF', darkText = '#0F172A'): string {
  return isDarkHex(bgHex) ? lightText : darkText;
}
