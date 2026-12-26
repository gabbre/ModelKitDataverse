import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, passaggio, useCatalog } from '../lib/app';
import { filterKits, GRADI, NO_FILTERS, scaleNum, ST, type Filters, type Kit, type Sort, type Status } from '../lib/kit';
import { storage } from '../lib/storage';
import { Btn, Chip, Foto, Ico, IconBtn, Scelta, Stato } from '../ui/base';
import { useTema } from '../ui/tema';

const ORDINE: Status[] = ['ordinato', 'scatola', 'costruzione', 'finito', 'wishlist'];
const apri = (k: Kit) => router.push({ pathname: '/kit/[id]', params: { id: k.id } });
const tag = (k: Kit) => [k.brand, k.code].filter(Boolean).join(' · ');

function Scheda({ k, lista }: { k: Kit; lista: boolean }) {
  const { c } = useTema();
  const info = k.bootleg && k.copyOf ? '≈ ' + k.copyOf : k.notes;
  const segni = [k.scale, k.grade && k.grade !== 'NG' ? k.grade : ''].filter(Boolean) as string[];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[tag(k), k.name, k.scale, ST[k.status]].filter(Boolean).join(', ')} onPress={() => apri(k)}
      style={({ pressed }) => [s.card, lista && s.riga, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.8 : 1 }]}>
      <View>
        <Foto path={k.photo} style={lista ? { width: 104, flex: 1, minHeight: 92 } : { width: '100%', aspectRatio: 4 / 3 }} />
        {!lista && <View style={s.segni}>{segni.map((t) => <Text key={t} style={s.segno}>{t}</Text>)}</View>}
        {k.bootleg && <Text style={[s.boot, { backgroundColor: c.danger, color: c.surface }]}>Bootleg</Text>}
      </View>
      <View style={s.corpo}>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{[tag(k), ...(lista ? segni : [])].filter(Boolean).join(' · ')}</Text>
        <Text numberOfLines={2} style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{k.name || '(senza nome)'}</Text>
        {!!info && <Text numberOfLines={1} style={{ color: c.muted, fontSize: 13 }}>{info}</Text>}
        <View style={{ flexGrow: 1 }} />
        <Stato v={k.status} />
      </View>
    </Pressable>
  );
}

function Foglio({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const { c } = useTema(), i = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="Chiudi" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)' }} onPress={onClose} />
      <View style={{ maxHeight: '80%', backgroundColor: c.bg, paddingBottom: i.bottom + 12 }}>{children}</View>
    </Modal>
  );
}

export default function Home() {
  const { c } = useTema(), i = useSafeAreaInsets(), { width } = useWindowDimensions();
  const { kits, status, pending } = useCatalog();
  const [f, setF] = useState<Filters>(NO_FILTERS), [lista, setLista] = useState(false);
  const [foglio, setFoglio] = useState<'' | 'filtri' | 'aggiungi'>(''), [aggiorna, setAggiorna] = useState(false);
  const up = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }));

  useEffect(() => { storage.get('vista').then((v) => setLista(v === 'lista')).catch(() => {}); }, []);
  const vista = () => { setLista(!lista); storage.set('vista', lista ? 'griglia' : 'lista').catch(() => {}); };

  const list = useMemo(() => filterKits(kits, f), [kits, f]);
  const scale = useMemo(() => [...new Set(kits.map((k) => k.scale).filter(Boolean) as string[])].sort((a, b) => scaleNum(a) - scaleNum(b)), [kits]);
  const marche = useMemo(() => [...new Set(kits.map((k) => k.brand).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b)), [kits]);
  const attivi = [f.scale, f.brand, f.grade, f.boot, f.sort !== 'new'].filter(Boolean).length;
  const col = lista ? Math.max(1, Math.floor(width / 420)) : Math.max(2, Math.floor(width / 190));
  const tutte = (v: string[]) => [{ v: '', t: 'Tutte' }, ...v.map((x) => ({ v: x, t: x }))];

  const vai = (path: '/scalemates' | '/modifica') => {
    setFoglio(''); passaggio.bozza = null; passaggio.perModulo = null; router.push(path);
  };

  return (
    <View style={{ flex: 1, paddingTop: i.top }}>
      <View style={s.testa}>
        <Image source={require('../../assets/icon.png')} style={{ width: 38, height: 38, borderRadius: 10 }} />
        <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, color: c.text, fontSize: 21, fontWeight: '800' }}>Model Kit Dataverse</Text>
        <IconBtn n="opzioni" label="Impostazioni" onPress={() => router.push('/impostazioni')} />
      </View>
      <View style={[s.testa, { paddingTop: 0 }]}>
        <View style={[s.cerca, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Ico n="cerca" size={18} color={c.muted} />
          <TextInput accessibilityLabel="Cerca" placeholder="Marca, nome, codice…" placeholderTextColor={c.muted} value={f.q} onChangeText={(q) => up({ q })}
            returnKeyType="search" autoCorrect={false} style={{ flex: 1, minWidth: 0, color: c.text, fontSize: 16, paddingVertical: 10 }} />
          {!!f.q && <Pressable accessibilityLabel="Cancella ricerca" hitSlop={12} onPress={() => up({ q: '' })}><Ico n="chiudi" size={18} color={c.muted} /></Pressable>}
        </View>
        <IconBtn n="filtri" label={attivi ? 'Filtri, attivi: ' + attivi : 'Filtri'} on={!!attivi} onPress={() => setFoglio('filtri')} />
        <IconBtn n={lista ? 'griglia' : 'lista'} label={lista ? 'Vista a griglia' : 'Vista a lista'} onPress={vista} />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingBottom: 10 }}>
          <Chip t="Tutti" n={kits.length} icon="tutti" on={!f.status} onPress={() => up({ status: '' })} />
          {ORDINE.map((v) => <Chip key={v} t={ST[v]} n={kits.filter((k) => k.status === v).length} icon={v} on={f.status === v} onPress={() => up({ status: f.status === v ? '' : v })} />)}
        </ScrollView>
      </View>
      {!!status && <Text accessibilityLiveRegion="polite" style={[s.avviso, { color: c.text, backgroundColor: pending ? c.b4 : c.b1 }]}>{status}</Text>}

      <FlatList key={(lista ? 'l' : 'g') + col} data={list} numColumns={col} keyExtractor={(k) => k.id} renderItem={({ item }) => (
        <View style={{ width: `${100 / col}%`, padding: 5 }}><Scheda k={item} lista={lista} /></View>
      )}
        contentContainerStyle={{ paddingHorizontal: 9, paddingBottom: i.bottom + 90 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={aggiorna} onRefresh={async () => { setAggiorna(true); await engine.sync(); setAggiorna(false); }} />}
        ListEmptyComponent={<View style={{ alignItems: 'center', padding: 40, gap: 12 }}>
          <Ico n="scatola" size={44} color={c.muted} />
          <Text style={{ color: c.muted, textAlign: 'center' }}>{kits.length ? 'Nessun kit corrisponde alla ricerca o ai filtri.' : 'Qui compariranno i tuoi kit.'}</Text>
          {!!kits.length && <Btn t="Togli i filtri" onPress={() => setF(NO_FILTERS)} />}
        </View>} />

      <Btn t="Aggiungi kit" icon="plus" kind="primary" onPress={() => setFoglio('aggiungi')} style={[s.fab, { bottom: i.bottom + 16 }]} />

      <Foglio open={foglio === 'aggiungi'} onClose={() => setFoglio('')}>
        <View style={{ padding: 16, gap: 10 }}>
          <Btn t="Cerca su Scalemates" icon="cerca" kind="primary" onPress={() => vai('/scalemates')} />
          <Btn t="Compila a mano" icon="matita" onPress={() => vai('/modifica')} />
        </View>
      </Foglio>
      <Foglio open={foglio === 'filtri'} onClose={() => setFoglio('')}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}>
          <Scelta<Sort> label="Ordina per" value={f.sort} onChange={(sort) => up({ sort })}
            items={[{ v: 'new', t: 'Più recenti' }, { v: 'brand', t: 'Marca' }, { v: 'name', t: 'Nome' }, { v: 'scale', t: 'Scala' }]} />
          <Scelta label="Scala" value={f.scale} onChange={(v) => up({ scale: v })} items={tutte(scale)} />
          <Scelta label="Marca" value={f.brand} onChange={(v) => up({ brand: v })} items={tutte(marche)} />
          <Scelta label="Grado" value={f.grade} onChange={(v) => up({ grade: v })} items={[{ v: '', t: 'Tutti' }, ...Object.entries(GRADI).map(([v, t]) => ({ v, t }))]} />
          <Scelta<Filters['boot']> label="Tipo" value={f.boot} onChange={(v) => up({ boot: v })} items={[{ v: '', t: 'Tutti' }, { v: 'no', t: 'Solo originali' }, { v: 'si', t: 'Solo bootleg' }]} />
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10 }}>
          <Btn t="Azzera" style={{ flex: 1 }} disabled={!attivi} onPress={() => setF({ ...NO_FILTERS, q: f.q, status: f.status })} />
          <Btn t={'Mostra ' + list.length + ' kit'} kind="primary" style={{ flex: 2 }} onPress={() => setFoglio('')} />
        </View>
      </Foglio>
    </View>
  );
}

const s = StyleSheet.create({
  testa: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  cerca: { flex: 1, minWidth: 0, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10 },
  avviso: { marginHorizontal: 14, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, fontSize: 13, overflow: 'hidden' },
  card: { flex: 1, borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  riga: { flexDirection: 'row' },
  corpo: { flex: 1, padding: 10, gap: 4 },
  segni: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', gap: 5 },
  segno: { backgroundColor: 'rgba(0,0,0,.68)', color: '#fff', fontSize: 12, fontWeight: '600', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  boot: { position: 'absolute', left: 8, top: 8, fontSize: 11, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  fab: { position: 'absolute', right: 16, borderRadius: 99, paddingHorizontal: 20, minHeight: 52, elevation: 5 },
});
