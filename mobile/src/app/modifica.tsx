import * as Clipboard from 'expo-clipboard';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, fotoDaScheda, passaggio, ritaglia } from '../lib/app';
import { detectGrade, GRADI, isKitUrl, newId, parseUrl, SCALE, ST, type Kit, type Scheda, type Status } from '../lib/kit';
import { Btn, Campo, Chip, Foto, Nota, Scelta } from '../ui/base';
import { useTema } from '../ui/tema';

const VUOTO = { url: '', brand: '', code: '', name: '', scale: '', grade: 'NG', status: 'scatola' as Status, notes: '', bootleg: false, copyOf: '', photo: null as string | null };
type Modulo = typeof VUOTO;
const daKit = (k?: Kit): Modulo => (k ? {
  url: k.url || '', brand: k.brand || '', code: k.code || '', name: k.name || '', scale: k.scale || '', grade: k.grade || 'NG',
  status: k.status, notes: k.notes || '', bootleg: !!k.bootleg, copyOf: k.copyOf || '', photo: k.photo || null,
} : VUOTO);

export default function Modifica() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { c } = useTema(), i = useSafeAreaInsets(), nav = useNavigation();
  const [orig] = useState(() => engine.get().kits.find((k) => k.id === id));
  const [m, setM] = useState<Modulo>(() => daKit(orig));
  const [msg, setMsg] = useState(''), [wait, setWait] = useState(false), [fatto, setFatto] = useState(false);
  const gradoScelto = useRef(!!orig);
  const up = (p: Partial<Modulo>) => setM((x) => ({ ...x, ...p }));
  const cambiato = JSON.stringify(m) !== JSON.stringify(daKit(orig));

  usePreventRemove(cambiato && !fatto, ({ data }) => {
    Alert.alert('Uscire senza salvare?', 'Le modifiche a questo kit andranno perse.', [
      { text: 'Continua a modificare', style: 'cancel' },
      { text: 'Esci', style: 'destructive', onPress: () => nav.dispatch(data.action) },
    ]);
  });
  // si esce solo dopo che il blocco qui sopra e' stato tolto
  useEffect(() => { if (fatto) { if (id && !engine.get().kits.some((k) => k.id === id)) router.dismissAll(); else router.back(); } }, [fatto, id]);

  const daScheda = async (d: Scheda) => {
    setM((x) => ({
      ...x, url: d.url, brand: d.brand || x.brand, code: d.code || x.code, name: d.name || x.name, scale: d.scale || x.scale,
      grade: gradoScelto.current ? x.grade : detectGrade(d.name || x.name),
    }));
    if (!d.photo) return setMsg('Dati letti da Scalemates, ma la foto non era disponibile: aggiungila tu.');
    try { up({ photo: await fotoDaScheda(d.photo) }); setMsg('Dati e foto letti da Scalemates: controlla e salva.'); } catch { setMsg('Dati letti, ma la foto non è utilizzabile.'); }
  };
  useEffect(() => {
    const d = passaggio.bozza; passaggio.bozza = null;
    if (d) void daScheda(d);
    return () => { passaggio.perModulo = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const daLink = (u: string) => {
    u = u.trim(); up({ url: u });
    const p = parseUrl(u);
    if (!p) return setMsg('Non riconosco questo link di Scalemates.');
    setM((x) => {
      const name = x.name || p.name;
      return { ...x, brand: x.brand || p.brand, code: x.code || p.code, name, grade: gradoScelto.current ? x.grade : detectGrade(name) };
    });
    setMsg('Dati letti dal link. Apri la scheda per prendere anche foto e scala.');
  };
  const apriScheda = () => {
    passaggio.perModulo = (d) => void daScheda(d);
    const q = [m.brand, m.code, m.name].join(' ').trim();
    router.push({ pathname: '/scalemates', params: isKitUrl(m.url) ? { url: m.url } : { q } });
  };

  const scatta = async (camera: boolean) => {
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setMsg('Per scattare serve il permesso della fotocamera.');
      const r = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 1 });
      if (r.canceled) return;
      const a = r.assets[0], ctx = ImageManipulator.manipulate(a.uri);
      if (Math.max(a.width, a.height) > 700) ctx.resize(a.width >= a.height ? { width: 700 } : { height: 700 });
      const out = await (await ctx.renderAsync()).saveAsync({ base64: true, compress: 0.78, format: SaveFormat.JPEG });
      up({ photo: await engine.addPhoto(out.base64!) }); setMsg('');
    } catch { setMsg('Immagine non leggibile.'); }
  };
  const taglia = async () => {
    try { const p = await ritaglia(m.photo!); if (p) up({ photo: p }); setMsg(p ? 'Bordi bianchi rimossi.' : 'Nessun bordo bianco da togliere.'); } catch { setMsg('Non riesco a ritagliare questa foto.'); }
  };

  const salva = async () => {
    const t = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as Modulo;
    if (!t.brand && !t.name) return setMsg('Inserisci almeno marca o nome.');
    setWait(true);
    // si parte dalla versione piu' recente, per non perdere campi aggiunti altrove
    const base = engine.get().kits.find((k) => k.id === id) ?? orig ?? { id: newId(), added: Date.now() };
    try {
      await engine.save({ ...base, ...t, copyOf: t.bootleg ? t.copyOf : '' }, !!t.photo && t.photo !== orig?.photo);
      setFatto(true);
    } catch { setWait(false); setMsg('Non riesco a salvare sul telefono: controlla lo spazio libero.'); }
  };
  const elimina = () => Alert.alert('Eliminare questo kit?', m.name || m.brand, [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Elimina', style: 'destructive', onPress: () => void engine.remove(orig!.id).then(() => setFatto(true)) },
  ]);

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={i.top + 56} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: orig ? 'Modifica kit' : 'Nuovo kit' }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {!!m.photo && <Foto path={m.photo} fit="contain" style={{ height: 220, borderRadius: 12, marginBottom: 10 }} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn t="Scatta foto" style={{ flex: 1 }} onPress={() => void scatta(true)} />
          <Btn t="Galleria" style={{ flex: 1 }} onPress={() => void scatta(false)} />
        </View>
        {!!m.photo && <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <Btn t="Ritaglia bordi" style={{ flex: 1 }} onPress={() => void taglia()} />
          <Btn t="Rimuovi foto" kind="danger" style={{ flex: 1 }} onPress={() => up({ photo: null })} />
        </View>}

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <Campo label="Link scheda Scalemates" value={m.url} onChangeText={(url) => up({ url })} onEndEditing={(e) => { const u = e.nativeEvent.text; if (u) daLink(u); }}
            autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://www.scalemates.com/kits/…" />
          <Btn t="Incolla" onPress={async () => { const t = await Clipboard.getStringAsync(); if (t.trim()) daLink(t); else setMsg('Gli appunti sono vuoti: copia prima il link della scheda.'); }} />
        </View>
        <Btn t={isKitUrl(m.url) ? 'Prendi dati e foto dalla scheda' : 'Cerca su Scalemates'} icon="cerca" style={{ marginTop: 8 }} onPress={apriScheda} />

        <Campo label="Nome del kit" value={m.name} onChangeText={(name) => up(gradoScelto.current ? { name } : { name, grade: detectGrade(name) })} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Campo label="Marca" value={m.brand} onChangeText={(brand) => up({ brand })} /></View>
          <View style={{ flex: 1 }}><Campo label="Codice" value={m.code} onChangeText={(code) => up({ code })} /></View>
        </View>
        <Campo label="Scala" value={m.scale} onChangeText={(scale) => up({ scale })} placeholder="es. 1/48" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginTop: 8 }} contentContainerStyle={{ gap: 8 }}>
          {SCALE.map((v) => <Chip key={v} t={v} on={m.scale === v} onPress={() => up({ scale: v })} />)}
        </ScrollView>
        <Scelta label="Grado" scroll value={m.grade} onChange={(grade) => { gradoScelto.current = true; up({ grade }); }} items={Object.entries(GRADI).map(([v, t]) => ({ v, t }))} />
        <Scelta<Status> label="Stato" value={m.status} onChange={(status) => up({ status })} items={(Object.keys(ST) as Status[]).map((v) => ({ v, t: ST[v] }))} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
          <Text style={{ color: c.text, fontSize: 16 }}>Bootleg (kit non originale)</Text>
          <Switch accessibilityLabel="Bootleg" value={m.bootleg} onValueChange={(bootleg) => up({ bootleg })} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.surface} />
        </View>
        {m.bootleg && <Campo label="Copia di (kit originale)" value={m.copyOf} onChangeText={(copyOf) => up({ copyOf })} />}
        <Campo label="Note" value={m.notes} onChangeText={(notes) => up({ notes })} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} />
        {orig && <Btn t="Elimina kit" kind="danger" style={{ marginTop: 24 }} onPress={elimina} />}
      </ScrollView>
      <View style={{ padding: 12, paddingBottom: i.bottom + 12, gap: 8, backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.border }}>
        {!!msg && <Nota>{msg}</Nota>}
        <Btn t="Salva" kind="primary" disabled={wait || !cambiato} onPress={() => void salva()} />
      </View>
    </KeyboardAvoidingView>
  );
}
