import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, passaggio, useCatalog } from '../../lib/app';
import { GRADI, isKitUrl, ST, type Status } from '../../lib/kit';
import { Btn, Etichetta, Foto, Nota, Scelta } from '../../ui/base';
import { useTema } from '../../ui/tema';

export default function VediKit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTema(), i = useSafeAreaInsets(), { height } = useWindowDimensions();
  const k = useCatalog().kits.find((x) => x.id === id);
  if (!k) return <View style={{ padding: 24 }}><Nota>Questo kit non è più nel catalogo.</Nota></View>;
  const tags = [k.scale, GRADI[k.grade || 'NG'] || k.grade, k.bootleg ? 'Bootleg' : ''].filter(Boolean) as string[];
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: i.bottom + 24 }}>
      <Stack.Screen options={{ title: k.brand || 'Kit' }} />
      {!!k.photo && <Foto path={k.photo} fit="contain" style={{ width: '100%', height: Math.min(420, height * 0.45) }} />}
      <View style={{ padding: 16 }}>
        <Text style={{ color: c.muted, fontSize: 14 }}>{[k.brand, k.code].filter(Boolean).join(' · ')}</Text>
        <Text accessibilityRole="header" selectable style={{ color: c.text, fontSize: 24, fontWeight: '800', marginTop: 2 }}>{k.name || '(senza nome)'}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {tags.map((t) => <Text key={t} style={[s.tag, { color: c.text, backgroundColor: c.b1 }]}>{t}</Text>)}
        </View>
        <Scelta<Status> label="Stato" value={k.status} onChange={(status) => { if (status !== k.status) void engine.save({ ...k, status }); }}
          items={(Object.keys(ST) as Status[]).map((v) => ({ v, t: ST[v] }))} />
        {k.bootleg && !!k.copyOf && <><Etichetta t="Bootleg di" /><Text selectable style={{ color: c.text, fontSize: 16 }}>{k.copyOf}</Text></>}
        {!!k.notes && <><Etichetta t="Note" /><Text selectable style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{k.notes}</Text></>}
        <View style={{ gap: 10, marginTop: 24 }}>
          <Btn t="Modifica" icon="matita" kind="primary" onPress={() => { passaggio.bozza = null; router.push({ pathname: '/modifica', params: { id: k.id } }); }} />
          {isKitUrl(k.url) && <Btn t="Apri su Scalemates" onPress={() => void Linking.openURL(k.url!)} />}
        </View>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({ tag: { fontSize: 13, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' } });
