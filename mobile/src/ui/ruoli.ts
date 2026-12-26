// Ruoli di colore Material 3 ricavati dai temi del sito o dai colori del telefono.
import type { Palette } from './temi.ts';

export interface Colori extends Palette {
  primaryContainer: string; onPrimaryContainer: string;
  secondaryContainer: string; onSecondaryContainer: string;
  /** schede */ card: string;
  /** barra di ricerca, fogli e finestre */ container: string;
  /** campi di testo e pulsanti disattivati */ containerHigh: string;
  outline: string;
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** quota di a (0-1) mescolata a b */
export const mix = (a: string, b: string, q: number) => {
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v * q + y[i] * (1 - q)).toString(16).padStart(2, '0')).join('');
};
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrasto = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Avvicina il colore al testo finche' si legge bene su tutti gli sfondi indicati. */
const leggibile = (c: string, testo: string, sfondi: string[]) => {
  let out = c;
  for (let q = 1; q >= 0 && sfondi.some((s) => contrasto(out, s) < 4.5); q -= 0.05) out = mix(c, testo, Math.max(0, q));
  return out;
};

export function daTema(p: Palette, dark: boolean): Colori {
  const primaryContainer = mix(p.accent, dark ? p.bg : '#ffffff', dark ? 0.38 : 0.26);
  const secondaryContainer = mix(p.accent, dark ? p.bg : '#ffffff', dark ? 0.27 : 0.18);
  const container = mix(p.accent, p.surface, dark ? 0.08 : 0.07);
  const containerHigh = mix(p.accent, p.surface, dark ? 0.13 : 0.1);
  const sfondi = [p.bg, p.surface, container, containerHigh];
  return {
    ...p, primaryContainer, secondaryContainer, container, containerHigh, card: p.surface,
    accent: leggibile(p.accent, p.text, sfondi),
    accentText: leggibile(p.accentText, dark ? '#000000' : '#ffffff', [leggibile(p.accent, p.text, sfondi)]),
    muted: leggibile(p.muted, p.text, sfondi), danger: leggibile(p.danger, p.text, sfondi),
    onPrimaryContainer: leggibile(mix(p.accent, p.text, 0.4), p.text, [primaryContainer]),
    onSecondaryContainer: leggibile(mix(p.accent, p.text, 0.25), p.text, [secondaryContainer]),
    outline: mix(p.text, p.bg, 0.45),
  };
}

/** Material You: toni standard di Android 12+. base fornisce solo i colori degli stati. */
export function daTelefono(t: Record<string, string>, base: Palette, dark: boolean): Colori {
  const c = dark ? {
    bg: t.n1_900, surface: t.n1_900, card: t.n1_800, text: t.n1_100, muted: t.n2_200, border: t.n2_700, outline: t.n2_400,
    accent: t.a1_200, accentText: t.a1_800, primaryContainer: t.a1_700, onPrimaryContainer: t.a1_100,
    secondaryContainer: t.a2_700, onSecondaryContainer: t.a2_100, danger: '#ffb4ab',
    container: t.n1_800, containerHigh: mix(t.n1_700, t.n1_800, 0.6),
  } : {
    bg: t.n1_10, surface: t.n1_10, card: mix(t.a1_100, t.n1_10, 0.28), text: t.n1_900, muted: t.n2_700, border: t.n2_200, outline: t.n2_500,
    accent: t.a1_600, accentText: t.a1_0, primaryContainer: t.a1_100, onPrimaryContainer: t.a1_900,
    secondaryContainer: t.a2_100, onSecondaryContainer: t.a2_900, danger: '#ba1a1a',
    container: mix(t.a1_100, t.n1_50, 0.35), containerHigh: mix(t.a1_100, t.n1_50, 0.55),
  };
  return { ...base, ...c, b1: c.containerHigh };
}
