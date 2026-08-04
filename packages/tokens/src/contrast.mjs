/**
 * WCAG contrast maths.
 *
 * Kept in the tokens package and exported, so that the token tests, the
 * component tests, the docs site and any consuming application all compute
 * contrast the same way rather than each reimplementing it slightly wrong.
 *
 * Implements the relative-luminance and contrast-ratio definitions from
 * WCAG 2.x (https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio).
 */

/** Expand #abc / #aabbcc / #aabbccdd into [r, g, b] 0-255, ignoring alpha. */
export function parseHex(hex) {
  const value = String(hex).trim().replace(/^#/, '')
  const full =
    value.length === 3 || value.length === 4
      ? value
          .slice(0, 3)
          .split('')
          .map((c) => c + c)
          .join('')
      : value.slice(0, 6)

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Not a hex colour: ${hex}`)
  }
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
}

const toLinear = (channel) => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance. */
export function luminance(hex) {
  const [r, g, b] = parseHex(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, always >= 1. */
export function contrastRatio(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

/** Round the way a conformance report does: down, so 4.4999 never reads as 4.5. */
export const round = (ratio) => Math.floor(ratio * 100) / 100

/**
 * WCAG thresholds, named so failures read as specifications rather than
 * magic numbers.
 */
export const WCAG = {
  AA_NORMAL: 4.5, // 1.4.3
  AA_LARGE: 3, // 1.4.3: >=24px, or >=18.66px bold
  AAA_NORMAL: 7, // 1.4.6
  AAA_LARGE: 4.5, // 1.4.6
  NON_TEXT: 3, // 1.4.11: UI components and graphical objects
}
