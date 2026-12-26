import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { usePhoto } from '../lib/app';
import { ST, type Status } from '../lib/kit';
import { useTema } from './tema';
import type { Palette } from './temi';

const ICONE = {
  tutti: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  ordinato: 'M2 6h11v10H2zM13 9h4l4 4v3h-8M5.2 17.5a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0M15.2 17.5a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0',
  scatola: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5 12 12l9-4.5M12 12v9',
  costruzione: 'M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a2 2 0 0 0 2.8 2.8l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
  finito: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m5 0 3 3 5-6',
  wishlist: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  matita: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  griglia: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  plus: 'M12 5v14M5 12h14',
  filtri: 'M4 6h16M7 12h10M10 18h4',
  opzioni: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  cerca: 'M4 11a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 4 4',
  chiudi: 'M6 6l12 12M18 6 6 18',
  indietro: 'M15 5l-7 7 7 7',
};
export type Icona = keyof typeof ICONE;
export const Ico = ({ n, size = 20, color }: { n: Icona; size?: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d={ICONE[n]} />
  </Svg>
);

export function Btn({ t, icon, onPress, kind, disabled, style }: {
  t: string; icon?: Icona; onPress: () => void; kind?: 'primary' | 'danger'; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTema();
  const fg = kind === 'primary' ? c.accentText : kind === 'danger' ? c.danger : c.text;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, {
        backgroundColor: kind === 'primary' ? c.accent : c.surface, borderColor: kind === 'primary' ? c.accent : c.border,
        opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
      }, style]}>
      {icon && <Ico n={icon} size={18} color={fg} />}
      <Text style={{ color: fg, fontSize: 15, fontWeight: '600', flexShrink: 1, textAlign: 'center' }}>{t}</Text>
    </Pressable>
  );
}
export function IconBtn({ n, label, onPress, on, disabled }: { n: Icona; label: string; onPress: () => void; on?: boolean; disabled?: boolean }) {
  const { c } = useTema();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.icon, { backgroundColor: on ? c.accent : c.surface, borderColor: on ? c.accent : c.border, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Ico n={n} color={on ? c.accentText : c.text} />
    </Pressable>
  );
}
export function Chip({ t, n, icon, on, onPress }: { t: string; n?: number; icon?: Icona; on: boolean; onPress: () => void }) {
  const { c } = useTema(), fg = on ? c.accentText : c.text;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={[s.chip, { backgroundColor: on ? c.accent : c.surface, borderColor: on ? c.accent : c.border }]}>
      {icon && <Ico n={icon} size={16} color={fg} />}
      <Text style={{ color: fg, fontSize: 14 }}>{t}</Text>
      {n !== undefined && <Text style={{ color: fg, fontSize: 14, fontWeight: '700' }}>{n}</Text>}
    </Pressable>
  );
}
export function Scelta<T extends string>({ label, items, value, onChange, scroll }: {
  label: string; items: { v: T; t: string }[]; value: T; onChange: (v: T) => void; scroll?: boolean;
}) {
  const chips = items.map((i) => <Chip key={i.v} t={i.t} on={i.v === value} onPress={() => onChange(i.v)} />);
  return (
    <View>
      <Etichetta t={label} />
      {scroll ? <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>{chips}</ScrollView>
        : <View style={s.wrap}>{chips}</View>}
    </View>
  );
}
export function Etichetta({ t }: { t: string }) {
  const { c } = useTema();
  return <Text style={{ color: c.muted, fontSize: 13, marginTop: 14, marginBottom: 6 }}>{t}</Text>;
}
export function Campo({ label, style, ...p }: TextInputProps & { label: string }) {
  const { c } = useTema();
  return (
    <View style={{ flexGrow: 1, flexShrink: 1 }}>
      <Etichetta t={label} />
      <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} {...p}
        style={[s.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }, style]} />
    </View>
  );
}
export function Nota({ children }: { children: ReactNode }) {
  const { c } = useTema();
  return <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>{children}</Text>;
}

const SFONDO: Record<Status, keyof Palette> = { wishlist: 'b1', ordinato: 'b1', scatola: 'b2', costruzione: 'b4', finito: 'b3' };
export function Stato({ v }: { v: Status }) {
  const { c } = useTema();
  return (
    <View style={[s.badge, { backgroundColor: c[SFONDO[v]] }]}>
      <Ico n={v} size={14} color={c.text} />
      <Text style={{ color: c.text, fontSize: 12, fontWeight: '600' }}>{ST[v]}</Text>
    </View>
  );
}

/** Foto cifrata del kit; le scatole verticali si allineano in alto come sul sito. */
export function Foto({ path, fit = 'cover', style }: { path?: string | null; fit?: 'cover' | 'contain'; style?: StyleProp<ViewStyle> }) {
  const { c } = useTema(), uri = usePhoto(path);
  const [tall, setTall] = useState(false);
  return (
    <View style={[{ backgroundColor: c.b1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {uri ? (
        <Image source={{ uri }} recyclingKey={path} contentFit={fit} contentPosition={fit === 'cover' && tall ? 'top' : 'center'}
          onLoad={(e) => setTall(e.source.height > e.source.width)} style={StyleSheet.absoluteFill} />
      ) : <Ico n="scatola" size={38} color={c.muted} />}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 46, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  icon: { width: 46, height: 46, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, borderRadius: 99, borderWidth: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99 },
});
