import type { CSSProperties } from 'react';

/** Colours for the home page clothes rack, chosen in /admin/homepage. Values are "r g b". */
export const RACK_THEMES = [
  { key: 'walnut', label: 'Walnut', top: '43 27 16', bottom: '23 13 7', glow: '255 214 150', ink: '246 239 227', accent: '227 197 135', onAccent: '36 23 13', shadow: 0.75 },
  { key: 'black', label: 'Black', top: '30 29 28', bottom: '10 10 10', glow: '255 232 200', ink: '246 243 238', accent: '227 197 135', onAccent: '24 20 14', shadow: 0.8 },
  { key: 'oxblood', label: 'Wine red', top: '84 24 36', bottom: '46 11 19', glow: '255 190 160', ink: '250 238 232', accent: '234 202 146', onAccent: '58 15 24', shadow: 0.7 },
  { key: 'emerald', label: 'Emerald', top: '20 58 46', bottom: '8 30 24', glow: '214 240 190', ink: '240 245 236', accent: '227 200 140', onAccent: '12 38 30', shadow: 0.7 },
  { key: 'navy', label: 'Navy', top: '24 36 66', bottom: '10 16 34', glow: '190 210 255', ink: '238 241 248', accent: '227 200 142', onAccent: '16 24 46', shadow: 0.7 },
  { key: 'ivory', label: 'Ivory', top: '247 240 229', bottom: '226 211 188', glow: '255 255 255', ink: '40 27 17', accent: '122 82 28', onAccent: '255 250 240', shadow: 0.4 },
] as const;

export function rackThemeStyle(key: string): CSSProperties {
  const t = RACK_THEMES.find((x) => x.key === key) ?? RACK_THEMES[0];
  return {
    '--rk-top': t.top,
    '--rk-bottom': t.bottom,
    '--rk-glow': t.glow,
    '--rk-ink': t.ink,
    '--rk-accent': t.accent,
    '--rk-on-accent': t.onAccent,
    '--rk-shadow': t.shadow,
  } as CSSProperties;
}
