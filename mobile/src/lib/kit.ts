// Regole del catalogo, identiche a quelle del sito (index.html).
export type Status = 'wishlist' | 'ordinato' | 'scatola' | 'costruzione' | 'finito';
export interface Kit {
  id: string;
  added: number;
  url?: string;
  brand?: string;
  code?: string;
  name?: string;
  scale?: string;
  grade?: string;
  status: Status;
  notes?: string;
  bootleg?: boolean;
  copyOf?: string;
  /** percorso della foto cifrata nel ramo dati (img/….enc) */
  photo?: string | null;
}
/** Dati letti dalla scheda di Scalemates */
export interface Scheda {
  url: string; brand?: string; code?: string; name?: string; scale?: string; photo?: string;
}

export const ST: Record<Status, string> = {
  wishlist: 'Wishlist', ordinato: 'Ordinato', scatola: 'Backlog', costruzione: 'In costruzione', finito: 'Completato',
};
export const GRADI: Record<string, string> = {
  NG: 'No Grade', EG: 'EG · Entry Grade', HG: 'HG · High Grade', MG: 'MG · Master Grade', RG: 'RG · Real Grade',
  PG: 'PG · Perfect Grade', FM: 'FM · Full Mechanics', SD: 'SD · Super Deformed',
};
export const SCALE = ['1/144', '1/100', '1/72', '1/48', '1/35', '1/32', '1/24'];

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const isKitUrl = (u?: string | null) => /^https:\/\/(www\.)?scalemates\.com\/kits\/[^/?#]/i.test(u || '');
/** Android indica solo l'origine del messaggio (https://www.scalemates.com), non l'indirizzo della pagina. */
export const isScalemates = (origin?: string) => /^https:\/\/(www\.)?scalemates\.com(\/|$)/i.test(origin || '');
export const findKitUrl = (t: string) => t.match(/https:\/\/(www\.)?scalemates\.com\/kits\/\S+/i)?.[0] ?? null;
export const normUrl = (u?: string) => (u || '').split('#')[0].split('?')[0].replace(/\/$/, '').toLowerCase();
export const findByUrl = (kits: Kit[], u: string) => kits.find((k) => k.url && normUrl(k.url) === normUrl(u));

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** Marca, codice e nome ricavati dall'indirizzo della scheda. */
export function parseUrl(u: string) {
  const m = u.match(/\/kits\/([^/?#]+)/i);
  if (!m) return null;
  let slug = m[1];
  try { slug = decodeURIComponent(slug); } catch {}
  const t = slug.split('--')[0].split('-').filter(Boolean);
  if (t.length < 2) return null;
  let i = t.findIndex((x, j) => j > 0 && /\d/.test(x));
  if (i < 0) i = 1;
  const code = /\d/.test(t[i]) ? t[i].toUpperCase() : '';
  const rest = t.slice(code ? i + 1 : i).map((x) => (/\d/.test(x) ? x.toUpperCase() : cap(x)));
  return { brand: cap(t.slice(0, i).join(' ')), code, name: rest.join(' ') };
}

export function detectGrade(t = '') {
  const m = t.match(/^\s*(EG|HG|MG|RG|PG|FM|SD)(?=\s|[-:])/i) || t.match(/\b(EG|HG|MG|RG|PG|FM|SD)\b/i);
  if (m) return m[1].toUpperCase();
  const n: Record<string, string> = {
    'entry grade': 'EG', 'high grade': 'HG', 'master grade': 'MG', 'real grade': 'RG', 'perfect grade': 'PG',
    'full mechanics': 'FM', 'super deformed': 'SD',
  };
  for (const k in n) if (t.toLowerCase().includes(k)) return n[k];
  return 'NG';
}

export function scaleNum(s?: string) {
  const m = (s || '').match(/(\d+)\s*[/:]\s*(\d+)/);
  return m ? +m[2] / +m[1] : 1e9;
}

export type Sort = 'new' | 'brand' | 'name' | 'scale';
export interface Filters { q: string; status: string; scale: string; brand: string; grade: string; boot: '' | 'si' | 'no'; sort: Sort }
export const NO_FILTERS: Filters = { q: '', status: '', scale: '', brand: '', grade: '', boot: '', sort: 'new' };

export function filterKits(kits: Kit[], f: Filters): Kit[] {
  const q = f.q.toLowerCase().trim();
  const list = kits.filter((k) =>
    (!q || [k.brand, k.name, k.code, k.notes, k.copyOf, k.bootleg ? 'bootleg' : ''].join(' ').toLowerCase().includes(q)) &&
    (!f.status || k.status === f.status) && (!f.grade || (k.grade || 'NG') === f.grade) &&
    (!f.scale || k.scale === f.scale) && (!f.brand || k.brand === f.brand) &&
    (!f.boot || (f.boot === 'si') === !!k.bootleg));
  const by = (a?: string, b?: string) => (a || '').localeCompare(b || '');
  return list.sort((a, b) =>
    f.sort === 'brand' ? by(a.brand, b.brand) : f.sort === 'name' ? by(a.name, b.name)
      : f.sort === 'scale' ? scaleNum(a.scale) - scaleNum(b.scale) : b.added - a.added);
}

/** Legge un backup (oggetto {kits} o lista) e tiene solo i kit validi; null se non e' un backup. */
export function parseBackup(text: string): Kit[] | null {
  try {
    const d = JSON.parse(text), a = Array.isArray(d) ? d : d?.kits;
    return Array.isArray(a) ? a.filter((k) => k && k.id && ST[k.status as Status]) : null;
  } catch { return null; }
}
