import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  finitoSpunta: 'm5 12.5 4.5 4.5L19 7.5',
  matita: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  griglia: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  plus: 'M12 5v14M5 12h14',
  filtri: 'M4 6h16M7 12h10M10 18h4',
  opzioni: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  cerca: 'M4 11a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 4 4',
  chiudi: 'M6 6l12 12M18 6 6 18',
  indietro: 'M15 5l-7 7 7 7',
  copia: 'M9 9h11v11H9zM5 15H4V4h11v1',
  importa: 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14',
  esci: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H10',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM8.5 13a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
  galleria: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15 9h.01',
  taglia: 'M7 3v14h14M3 7h14v14',
  incolla: 'M9 5H6v16h12V5h-3M9 3h6v4H9z',
  nuvola: 'M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5 4 4 0 0 1 17.5 18z',
};
export type Icona = keyof typeof ICONE;
export const Ico = ({ n, size = 20, color }: { n: Icona; size?: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d={ICONE[n]} />
  </Svg>
);

type Tipo = 'primary' | 'tonal' | 'outlined' | 'text' | 'danger' | 'textDanger';
export function Btn({ t, icon, onPress, kind = 'tonal', disabled, style }: {
  t: string; icon?: Icona; onPress: () => void; kind?: Tipo; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTema();
  const [bg, col] = disabled && !kind.startsWith('text') ? [c.containerHigh, c.muted] : {
    primary: [c.accent, c.accentText], tonal: [c.secondaryContainer, c.onSecondaryContainer],
    outlined: ['transparent', c.accent], text: ['transparent', c.accent], danger: ['transparent', c.danger], textDanger: ['transparent', c.danger],
  }[kind];
  const bordo = !disabled && (kind === 'outlined' || kind === 'danger');
  return (
    <View style={[s.btnBox, style]}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} android_ripple={{ color: col + '24' }}
        style={[s.btn, { backgroundColor: bg, borderColor: bordo ? c.outline : 'transparent', opacity: disabled ? 0.6 : 1, paddingHorizontal: kind.startsWith('text') ? 12 : icon ? 18 : 24 }]}>
        {icon && <Ico n={icon} size={18} color={col} />}
        <Text style={{ color: col, fontSize: 15, fontWeight: '600', letterSpacing: 0.1, flexShrink: 1, textAlign: 'center' }}>{t}</Text>
      </Pressable>
    </View>
  );
}
/** Pulsante principale della schermata; "stretto" mostra solo l'icona. */
export function Fab({ t, icon, onPress, stretto }: { t: string; icon: Icona; onPress: () => void; stretto?: boolean }) {
  const { c } = useTema(), i = useSafeAreaInsets();
  return (
    <View style={[s.fab, { bottom: i.bottom + 16, backgroundColor: c.primaryContainer }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t} onPress={onPress} android_ripple={{ color: c.onPrimaryContainer + '24' }} style={[s.fabIn, { paddingHorizontal: stretto ? 16 : 20 }]}>
        <Ico n={icon} size={24} color={c.onPrimaryContainer} />
        {!stretto && <Text style={{ color: c.onPrimaryContainer, fontSize: 15, fontWeight: '600' }}>{t}</Text>}
      </Pressable>
    </View>
  );
}
export function IconBtn({ n, label, onPress, disabled }: { n: Icona; label: string; onPress: () => void; disabled?: boolean }) {
  const { c } = useTema();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      android_ripple={{ color: c.text + '24', borderless: true, radius: 22 }} style={[s.icon, { opacity: disabled ? 0.38 : 1 }]}>
      <Ico n={n} size={22} color={c.muted} />
    </Pressable>
  );
}
export function Chip({ t, n, icon, on, onPress }: { t: string; n?: number; icon?: Icona; on: boolean; onPress: () => void }) {
  const { c } = useTema(), fg = on ? c.onSecondaryContainer : c.muted, segno = on ? 'finitoSpunta' : icon;
  return (
    <View style={[s.chip, { backgroundColor: on ? c.secondaryContainer : 'transparent', borderColor: on ? c.secondaryContainer : c.outline + '80' }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} hitSlop={{ top: 6, bottom: 6 }}
        android_ripple={{ color: fg + '24' }} style={[s.chipIn, { paddingLeft: segno ? 10 : 16 }]}>
        {segno && <Ico n={segno} size={17} color={on ? fg : c.accent} />}
        <Text style={{ color: fg, fontSize: 14, fontWeight: '500' }}>{t}</Text>
        {n !== undefined && <Text style={{ color: fg, fontSize: 13 }}>{n}</Text>}
      </Pressable>
    </View>
  );
}
export function Scelta<T extends string>({ label, items, value, onChange, scroll }: {
  label: string; items: { v: T; t: string; icon?: Icona }[]; value: T; onChange: (v: T) => void; scroll?: boolean;
}) {
  const chips = items.map((i) => <Chip key={i.v} t={i.t} icon={i.icon} on={i.v === value} onPress={() => onChange(i.v)} />);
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
  return <Text style={{ color: c.accent, fontSize: 14, fontWeight: '600', marginTop: 22, marginBottom: 10 }}>{t}</Text>;
}
/** Campo "filled": l'etichetta sale quando si scrive. */
export function Campo({ label, style, placeholder, onFocus, onBlur, ...p }: TextInputProps & { label: string }) {
  const { c } = useTema(), [fuoco, setFuoco] = useState(false), su = fuoco || !!p.value;
  return (
    <View style={[s.campo, { backgroundColor: c.containerHigh, borderBottomColor: fuoco ? c.accent : c.outline, borderBottomWidth: fuoco ? 2 : 1, paddingBottom: fuoco ? 0 : 1 }]}>
      <Text numberOfLines={1} style={[s.etichetta, su ? { top: 8, fontSize: 12 } : { top: 17, fontSize: 16 }, { color: fuoco ? c.accent : c.muted }]}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholder={fuoco ? placeholder : undefined} placeholderTextColor={c.muted} cursorColor={c.accent} selectionColor={c.accent + '55'} {...p}
        onFocus={(e) => { setFuoco(true); onFocus?.(e); }} onBlur={(e) => { setFuoco(false); onBlur?.(e); }} style={[s.input, { color: c.text }, style]} />
    </View>
  );
}
export function Interruttore({ t, value, onChange }: { t: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTema();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={t} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={s.interruttore}>
      <Text style={{ color: c.text, fontSize: 16, flex: 1 }}>{t}</Text>
      <View style={[s.binario, { backgroundColor: value ? c.accent : c.containerHigh, borderColor: value ? c.accent : c.outline, alignItems: value ? 'flex-end' : 'flex-start' }]}>
        <View style={[s.pomello, value ? { width: 24, height: 24, backgroundColor: c.accentText } : { width: 16, height: 16, marginHorizontal: 6, backgroundColor: c.outline }]}>
          {value && <Ico n="finitoSpunta" size={16} color={c.accent} />}
        </View>
      </View>
    </Pressable>
  );
}
export function Nota({ children }: { children: ReactNode }) {
  const { c } = useTema();
  return <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>{children}</Text>;
}
/** Riquadro che raggruppa contenuti affini. */
export function Riquadro({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTema();
  return <View style={[{ backgroundColor: c.card, borderRadius: 20, padding: 16 }, style]}>{children}</View>;
}
/** Barra fissa in fondo con l'azione della schermata. */
export function BarraSotto({ children }: { children: ReactNode }) {
  const { c } = useTema(), i = useSafeAreaInsets();
  return <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: i.bottom + 12, gap: 10, backgroundColor: c.container }}>{children}</View>;
}
export function Foglio({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { c } = useTema(), i = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="Chiudi" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,.4)' }]} onPress={onClose} />
      <View style={{ flex: 1, pointerEvents: 'none' }} />
      <View style={[s.foglio, { backgroundColor: c.container, paddingBottom: i.bottom + 16 }]}>
        <View style={{ alignItems: 'center', paddingVertical: 14 }}><View style={{ width: 32, height: 4, borderRadius: 2, backgroundColor: c.outline }} /></View>
        {children}
      </View>
    </Modal>
  );
}
export function Voce({ icon, t, sotto, onPress }: { icon: Icona; t: string; sotto?: string; onPress: () => void }) {
  const { c } = useTema();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} android_ripple={{ color: c.text + '1f' }} style={s.voce}>
      <View style={[s.voceIco, { backgroundColor: c.secondaryContainer }]}><Ico n={icon} size={22} color={c.onSecondaryContainer} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 16 }}>{t}</Text>
        {!!sotto && <Text style={{ color: c.muted, fontSize: 14, marginTop: 2 }}>{sotto}</Text>}
      </View>
    </Pressable>
  );
}

const SFONDO: Record<Status, keyof Palette> = { wishlist: 'b1', ordinato: 'b1', scatola: 'b2', costruzione: 'b4', finito: 'b3' };
export function Stato({ v }: { v: Status }) {
  const { c } = useTema();
  return (
    <View style={[s.badge, { backgroundColor: c[SFONDO[v]] }]}>
      <Ico n={v} size={15} color={c.text} />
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
  btnBox: { borderRadius: 99, overflow: 'hidden' },
  btn: { minHeight: 48, paddingVertical: 10, borderRadius: 99, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  fab: { position: 'absolute', right: 16, borderRadius: 16, overflow: 'hidden', elevation: 3 },
  fabIn: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  chip: { borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  chipIn: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 7, paddingRight: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  campo: { flexGrow: 1, minHeight: 56, borderTopLeftRadius: 12, borderTopRightRadius: 12, marginTop: 12 },
  etichetta: { position: 'absolute', left: 16, right: 16, pointerEvents: 'none' },
  input: { minHeight: 54, paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8, fontSize: 16 },
  interruttore: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 16 },
  binario: { width: 52, height: 32, borderRadius: 16, borderWidth: 2, justifyContent: 'center' },
  pomello: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
  foglio: { maxHeight: '85%', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  voce: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 10 },
  voceIco: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
});
