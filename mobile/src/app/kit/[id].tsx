import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, passaggio, useCatalog } from '../../lib/app';
import { GRADI, isKitUrl, ST, type Status } from '../../lib/kit';
import { Btn, Fab, Foto, Nota, Riquadro, Scelta } from '../../ui/base';
import { useTema } from '../../ui/tema';

export default function VediKit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTema(), i = useSafeAreaInsets(), { height } = useWindowDimensions();
  const k = useCatalog().kits.find((x) => x.id === id);
  if (!k) return <View style={{ padding: 24 }}><Nota>Questo kit non è più nel catalogo.</Nota></View>;
  const dati = [['Marca', k.brand], ['Codice', k.code], ['Scala', k.scale], ['Grado', k.grade && k.grade !== 'NG' ? GRADI[k.grade] || k.grade : '']].filter(([, v]) => v);
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: i.bottom + 96 }}>
        {!!k.photo && <Foto path={k.photo} fit="contain" style={{ width: '100%', height: Math.min(420, height * 0.38), borderRadius: 28 }} />}
        <Text accessibilityRole="header" selectable style={{ color: c.text, fontSize: 28, lineHeight: 36, marginTop: 18 }}>{k.name || '(senza nome)'}</Text>
        {k.bootleg && <View style={[s.boot, { backgroundColor: c.danger }]}><Text style={{ color: c.surface, fontSize: 13, fontWeight: '600' }}>{k.copyOf ? 'Bootleg di ' + k.copyOf : 'Bootleg'}</Text></View>}
        <Scelta<Status> label="Stato" value={k.status} onChange={(status) => { if (status !== k.status) void engine.save({ ...k, status }); }}
          items={(Object.keys(ST) as Status[]).map((v) => ({ v, t: ST[v], icon: v }))} />
        {!!dati.length && <Riquadro style={s.dati}>
          {dati.map(([t, v]) => <View key={t} style={{ width: '50%', paddingVertical: 8, paddingRight: 12 }}>
            <Text style={{ color: c.muted, fontSize: 13 }}>{t}</Text>
            <Text selectable style={{ color: c.text, fontSize: 16, marginTop: 2 }}>{v}</Text>
          </View>)}
        </Riquadro>}
        {!!k.notes && <Riquadro style={{ marginTop: 12 }}>
          <Text style={{ color: c.muted, fontSize: 13 }}>Note</Text>
          <Text selectable style={{ color: c.text, fontSize: 16, lineHeight: 24, marginTop: 4 }}>{k.notes}</Text>
        </Riquadro>}
        {isKitUrl(k.url) && <Btn t="Apri su Scalemates" kind="outlined" style={{ marginTop: 20 }} onPress={() => void Linking.openURL(k.url!)} />}
      </ScrollView>
      <Fab t="Modifica" icon="matita" onPress={() => { passaggio.bozza = null; router.push({ pathname: '/modifica', params: { id: k.id } }); }} />
    </View>
  );
}
const s = StyleSheet.create({
  boot: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  dati: { marginTop: 22, paddingVertical: 8, flexDirection: 'row', flexWrap: 'wrap' },
});
