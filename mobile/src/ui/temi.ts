// Colori presi dai temi del sito (index.html).
export interface Palette {
  bg: string; surface: string; text: string; muted: string; border: string; accent: string; accentText: string;
  danger: string; b1: string; b2: string; b3: string; b4: string;
}
export const TEMI: Record<string, { nome: string; light: Palette; dark: Palette }> = {
  classico: {
    nome: 'Classico',
    light: { danger: '#b3261e', bg: '#f5f4f0', surface: '#ffffff', text: '#1b1d21', muted: '#666a72', border: '#e3e1da', accent: '#1f5f99', accentText: '#ffffff', b1: '#eceae4', b2: '#dceaf7', b3: '#dcf0df', b4: '#f8e8d0' },
    dark: { danger: '#f2958f', bg: '#131416', surface: '#1c1e21', text: '#eceded', muted: '#9a9ea6', border: '#2d3035', accent: '#7db8ee', accentText: '#0c1c2b', b1: '#282b30', b2: '#1d3347', b3: '#1d3826', b4: '#423320' },
  },
  moderno: {
    nome: 'Moderno',
    light: { danger: '#b3261e', bg: '#f4f5f9', surface: '#ffffff', text: '#0f172a', muted: '#64748b', border: '#e6e8ef', accent: '#4f46e5', accentText: '#ffffff', b1: '#eef0f6', b2: '#e0e7ff', b3: '#dcfce7', b4: '#fef3c7' },
    dark: { danger: '#f2958f', bg: '#0a0c12', surface: '#13161f', text: '#e8eaf2', muted: '#8a93a8', border: '#222737', accent: '#8e8bff', accentText: '#0a0c12', b1: '#1b2030', b2: '#1f2350', b3: '#143222', b4: '#3a2f14' },
  },
  mecha: {
    nome: 'Mecha',
    light: { danger: '#c1121f', bg: '#e6ecf4', surface: '#fbfcfe', text: '#0b1a33', muted: '#4f6283', border: '#b3c2da', accent: '#1d4ed8', accentText: '#ffffff', b1: '#dde5f1', b2: '#d3e2fb', b3: '#d9f0e2', b4: '#fbeccb' },
    dark: { danger: '#ff6b6b', bg: '#050912', surface: '#0b1322', text: '#e4ecf8', muted: '#7d90b0', border: '#1d3253', accent: '#3d9bff', accentText: '#04101f', b1: '#101c33', b2: '#0e2a52', b3: '#0e3322', b4: '#3a2c0b' },
  },
  officina: {
    nome: 'Officina',
    light: { danger: '#a8281f', bg: '#d6e3d3', surface: '#fbf6ea', text: '#2a2118', muted: '#7a6a55', border: '#cbb98f', accent: '#c9531a', accentText: '#ffffff', b1: '#eadfc6', b2: '#d7e3ea', b3: '#dcebcf', b4: '#f4dfbd' },
    dark: { danger: '#f0877d', bg: '#13211a', surface: '#2a241b', text: '#f1e7d3', muted: '#b09c80', border: '#4a3e2c', accent: '#f0894a', accentText: '#1a120a', b1: '#352d21', b2: '#24323a', b3: '#27391f', b4: '#4a3a1b' },
  },
  ibrido: {
    nome: 'Ibrido',
    light: { danger: '#c1121f', bg: '#eaf0f8', surface: '#ffffff', text: '#0c1a33', muted: '#5a6d8c', border: '#d3deee', accent: '#2563eb', accentText: '#ffffff', b1: '#e6edf8', b2: '#d6e5ff', b3: '#d8f2e3', b4: '#fdf0cf' },
    dark: { danger: '#ff6b6b', bg: '#060a14', surface: '#0e1626', text: '#e6edf9', muted: '#8093b3', border: '#1c2c4a', accent: '#4aa3ff', accentText: '#04101f', b1: '#131f36', b2: '#10294d', b3: '#0f3322', b4: '#3a2c0b' },
  },
  gundam: {
    nome: 'Gundam',
    light: { danger: '#cf222e', bg: '#eef0f3', surface: '#ffffff', text: '#141923', muted: '#525e73', border: '#cfd6e0', accent: '#164eb8', accentText: '#ffffff', b1: '#e5e9f0', b2: '#dce8fb', b3: '#d8f5ea', b4: '#fef0c7' },
    dark: { danger: '#ff6b72', bg: '#0d1118', surface: '#161c27', text: '#edf2f9', muted: '#92a0b8', border: '#2b3547', accent: '#4c96ff', accentText: '#071224', b1: '#1f2736', b2: '#162a4a', b3: '#103329', b4: '#3a2c0c' },
  },
};
