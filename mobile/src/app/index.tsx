import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, passaggio, useCatalog } from '../lib/app';
import { filterKits, GRADI, NO_FILTERS, scaleNum, ST, type Filters, type Kit, type Sort, type Status } from '../lib/kit';
import { storage } from '../lib/storage';
import { Btn, Chip, Fab, Foglio, Foto, Ico, IconBtn, Scelta, Stato, Voce } from '../ui/base';
import { useTema } from '../ui/tema';

const ORDINE: Status[] = ['ordinato', 'scatola', 'costruzione', 'finito', 'wishlist'];
const ORDINA: { v: Sort; t: string }[] = [{ v: 'new', t: 'Più recenti' }, { v: 'brand', t: 'Marca' }, { v: 'name', t: 'Nome' }, { v: 'scale', t: 'Scala' }];
const apri = (k: Kit) => router.push({ pathname: '/kit/[id]', params: { id: k.id } });
const tag = (k: Kit) => [k.brand, k.code].filter(Boolean).join(' · ');

function Scheda({ k, lista }: { k: Kit; lista: boolean }) {
  const { c } = useTema();
  const info = k.bootleg && k.copyOf ? '≈ ' + k.copyOf : k.notes;
  const segni = [k.scale, k.grade && k.grade !== 'NG' ? k.grade : ''].filter(Boolean) as string[];
  return (
    <View style={[s.card, { backgroundColor: c.card }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={[tag(k), k.name, k.scale, ST[k.status]].filter(Boolean).join(', ')} onPress={() => apri(k)}
        android_ripple={{ color: c.text + '1f', foreground: true }} style={[{ flex: 1 }, lista && { flexDirection: 'row' }]}>
        <View>
          <Foto path={k.photo} style={lista ? { width: 112, flex: 1, minHeight: 100 } : { width: '100%', aspectRatio: 4 / 3 }} />
          {!lista && <View style={s.segni}>{segni.map((t) => <Text key={t} style={s.segno}>{t}</Text>)}</View>}
          {k.bootleg && <Text style={[s.boot, { backgroundColor: c.danger, color: c.surface }]}>Bootleg</Text>}
        </View>
        <View style={s.corpo}>
          <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{[tag(k), ...(lista ? segni : [])].filter(Boolean).join(' · ')}</Text>
          <Text numberOfLines={2} style={{ color: c.text, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{k.name || '(senza nome)'}</Text>
          {!!info && <Text numberOfLines={1} style={{ color: c.muted, fontSize: 13 }}>{info}</Text>}
          <View style={{ flexGrow: 1, minHeight: 4 }} />
          <Stato v={k.status} />
        </View>
      </Pressable>
    </View>
  );
}

export default function Home() {
  const { c } = useTema(), i = useSafeAreaInsets(), { width } = useWindowDimensions();
  const { kits, status, pending } = useCatalog();
  const [f, setF] = useState<Filters>(NO_FILTERS), [lista, setLista] = useState(false);
  const [foglio, setFoglio] = useState<'' | 'filtri' | 'aggiungi'>(''), [aggiorna, setAggiorna] = useState(false);
  const [stretto, setStretto] = useState(false), y = useRef(0);
  const up = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }));

  useEffect(() => { storage.get('vista').then((v) => setLista(v === 'lista')).catch(() => {}); }, []);
  const vista = () => { setLista(!lista); setStretto(false); storage.set('vista', lista ? 'griglia' : 'lista').catch(() => {}); };

  const list = useMemo(() => filterKits(kits, f), [kits, f]);
  const scale = useMemo(() => [...new Set(kits.map((k) => k.scale).filter(Boolean) as string[])].sort((a, b) => scaleNum(a) - scaleNum(b)), [kits]);
  const marche = useMemo(() => [...new Set(kits.map((k) => k.brand).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b)), [kits]);
  const filtri = [f.scale, f.brand, f.grade, f.boot].filter(Boolean).length;
  const col = lista ? Math.max(1, Math.floor(width / 420)) : Math.max(2, Math.floor(width / 190));
  const tutte = (v: string[]) => [{ v: '', t: 'Tutte' }, ...v.map((x) => ({ v: x, t: x }))];

  const vai = (path: '/scalemates' | '/modifica') => {
    setFoglio(''); passaggio.bozza = null; passaggio.perModulo = null; router.push(path);
  };

  return (
    <View style={{ flex: 1, paddingTop: i.top }}>
      <View style={[s.cerca, { backgroundColor: c.container }]}>
        <Image source={require('../../assets/icon.png')} style={{ width: 36, height: 36, borderRadius: 18 }} />
        <TextInput accessibilityLabel="Cerca" placeholder="Cerca nei tuoi kit" placeholderTextColor={c.muted} value={f.q} onChangeText={(q) => up({ q })}
          returnKeyType="search" autoCorrect={false} cursorColor={c.accent} style={{ flex: 1, minWidth: 0, color: c.text, fontSize: 16, paddingVertical: 14 }} />
        {f.q ? <IconBtn n="chiudi" label="Cancella ricerca" onPress={() => up({ q: '' })} />
          : <IconBtn n="opzioni" label="Impostazioni" onPress={() => router.push('/impostazioni')} />}
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 6 }}>
          <Chip t="Tutti" n={kits.length} icon="tutti" on={!f.status} onPress={() => up({ status: '' })} />
          {ORDINE.map((v) => <Chip key={v} t={ST[v]} n={kits.filter((k) => k.status === v).length} icon={v} on={f.status === v} onPress={() => up({ status: f.status === v ? '' : v })} />)}
        </ScrollView>
      </View>
      <View style={s.riga}>
        <Text style={{ flex: 1, color: c.muted, fontSize: 14 }}>{list.length} kit · {ORDINA.find((o) => o.v === f.sort)!.t}</Text>
        <Btn t={filtri ? 'Filtri (' + filtri + ')' : 'Filtri'} icon="filtri" kind={filtri ? 'tonal' : 'text'} onPress={() => setFoglio('filtri')} />
        <IconBtn n={lista ? 'griglia' : 'lista'} label={lista ? 'Vista a griglia' : 'Vista a lista'} onPress={vista} />
      </View>
      {!!status && <View style={[s.avviso, { backgroundColor: pending ? c.b4 : c.containerHigh }]}>
        <Ico n="nuvola" size={18} color={c.text} />
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: c.text, fontSize: 14 }}>{status}</Text>
      </View>}

      <FlatList key={(lista ? 'l' : 'g') + col} data={list} numColumns={col} keyExtractor={(k) => k.id} renderItem={({ item }) => (
        <View style={{ width: `${100 / col}%`, padding: 5 }}><Scheda k={item} lista={lista} /></View>
      )}
        onScroll={(e) => {
          const n = e.nativeEvent.contentOffset.y;
          if (n < 24) setStretto(false); else if (Math.abs(n - y.current) > 12) setStretto(n > y.current); else return;
          y.current = n;
        }} scrollEventThrottle={32}
        contentContainerStyle={{ paddingHorizontal: 11, paddingBottom: i.bottom + 96 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={aggiorna} colors={[c.accent]} progressBackgroundColor={c.container} onRefresh={async () => { setAggiorna(true); await engine.sync(); setAggiorna(false); }} />}
        ListEmptyComponent={<View style={{ alignItems: 'center', padding: 40, gap: 16 }}>
          <View style={[s.vuoto, { backgroundColor: c.secondaryContainer }]}><Ico n="scatola" size={44} color={c.onSecondaryContainer} /></View>
          <Text style={{ color: c.muted, fontSize: 16, textAlign: 'center' }}>{kits.length ? 'Nessun kit corrisponde alla ricerca o ai filtri.' : 'Qui compariranno i tuoi kit.'}</Text>
          {!!kits.length && <Btn t="Togli i filtri" onPress={() => setF(NO_FILTERS)} />}
        </View>} />

      <Fab t="Aggiungi kit" icon="plus" stretto={stretto} onPress={() => setFoglio('aggiungi')} />

      <Foglio open={foglio === 'aggiungi'} onClose={() => setFoglio('')}>
        <Voce icon="cerca" t="Cerca su Scalemates" sotto="Dati e foto della scatola già compilati" onPress={() => vai('/scalemates')} />
        <Voce icon="matita" t="Compila a mano" sotto="Con foto da fotocamera o galleria" onPress={() => vai('/modifica')} />
      </Foglio>
      <Foglio open={foglio === 'filtri'} onClose={() => setFoglio('')}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }} style={{ marginTop: -14 }}>
          <Scelta<Sort> label="Ordina per" value={f.sort} onChange={(sort) => up({ sort })} items={ORDINA} />
          <Scelta label="Scala" value={f.scale} onChange={(v) => up({ scale: v })} items={tutte(scale)} />
          <Scelta label="Marca" value={f.brand} onChange={(v) => up({ brand: v })} items={tutte(marche)} />
          <Scelta label="Grado" value={f.grade} onChange={(v) => up({ grade: v })} items={[{ v: '', t: 'Tutti' }, ...Object.entries(GRADI).map(([v, t]) => ({ v, t }))]} />
          <Scelta<Filters['boot']> label="Tipo" value={f.boot} onChange={(v) => up({ boot: v })} items={[{ v: '', t: 'Tutti' }, { v: 'no', t: 'Solo originali' }, { v: 'si', t: 'Solo bootleg' }]} />
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12 }}>
          <Btn t="Azzera" kind="text" disabled={!filtri && f.sort === 'new'} onPress={() => setF({ ...NO_FILTERS, q: f.q, status: f.status })} />
          <Btn t={'Mostra ' + list.length + ' kit'} kind="primary" style={{ flex: 1 }} onPress={() => setFoglio('')} />
        </View>
      </Foglio>
    </View>
  );
}

const s = StyleSheet.create({
  cerca: { minHeight: 56, marginHorizontal: 16, marginVertical: 8, paddingLeft: 10, paddingRight: 4, borderRadius: 28, flexDirection: 'row', alignItems: 'center', gap: 12 },
  riga: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8 },
  avviso: { marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  card: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  corpo: { flex: 1, padding: 12, gap: 3 },
  segni: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', gap: 5 },
  segno: { backgroundColor: 'rgba(0,0,0,.68)', color: '#fff', fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  boot: { position: 'absolute', left: 8, top: 8, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  vuoto: { width: 96, height: 96, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
