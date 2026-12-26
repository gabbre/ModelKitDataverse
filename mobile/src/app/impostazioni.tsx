import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useCatalog } from '../lib/app';
import { parseBackup } from '../lib/kit';
import { readText } from '../lib/storage';
import { Etichetta, Nota, Riquadro, Voce } from '../ui/base';
import { chiedi } from '../ui/Dialogo';
import { colori, DINAMICO, useTema } from '../ui/tema';
import { TEMI } from '../ui/temi';

const SCELTE = [...(DINAMICO ? [{ v: 'dinamico', t: 'Dinamico' }] : []), ...Object.entries(TEMI).map(([v, t]) => ({ v, t: t.nome }))];

/** Anteprima di un tema con i suoi colori. */
function Tema({ v, t }: { v: string; t: string }) {
  const { c, dark, tema, setTema } = useTema(), p = colori(v, dark), on = tema === v;
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={'Tema ' + t} accessibilityState={{ checked: on }} onPress={() => setTema(v)} style={{ width: '33.33%', padding: 5 }}>
      <View style={[s.tema, { backgroundColor: p.bg, borderColor: on ? c.accent : c.border, borderWidth: on ? 3 : 1, padding: on ? 8 : 10 }]}>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: p.containerHigh }} />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[p.accent, p.primaryContainer, p.b4].map((x, n) => <View key={n} style={{ flex: 1, height: 24, borderRadius: 8, backgroundColor: x }} />)}
        </View>
      </View>
      <Text style={{ color: on ? c.accent : c.text, fontSize: 14, fontWeight: on ? '600' : '400', textAlign: 'center', marginTop: 6 }}>{t}</Text>
    </Pressable>
  );
}

export default function Impostazioni() {
  const i = useSafeAreaInsets(), { kits, pending } = useCatalog();
  const [msg, setMsg] = useState('');

  const importa = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'] });
      if (r.canceled) return;
      const arr = parseBackup(await readText(r.assets[0].uri));
      if (!arr?.length) return setMsg('Questo file non è un backup valido.');
      const nuovi = arr.filter((k) => !kits.some((x) => x.id === k.id)).length;
      const si = await chiedi({
        titolo: 'Importare ' + arr.length + ' kit?', ok: 'Importa', annulla: 'Annulla',
        testo: nuovi + ' nuovi. Gli altri ' + (arr.length - nuovi) + ' sostituiscono la versione attuale nel catalogo.',
      });
      if (!si) return;
      await engine.importKits(arr);
      setMsg('Importati ' + arr.length + ' kit.');
    } catch { setMsg('Importazione non riuscita: controlla il file.'); }
  };
  const esci = async () => {
    const testo = (pending ? 'Attenzione: ' + pending + ' modifiche non ancora inviate andranno perse. ' : '') + 'Per rientrare servirà la password.';
    if (await chiedi({ titolo: 'Uscire dal catalogo?', testo, ok: 'Esci', annulla: 'Annulla', pericolo: true })) await engine.logout();
  };

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: i.bottom + 24 }}>
      <Etichetta t="Tema" />
      <Riquadro style={{ padding: 11 }}>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>{SCELTE.map((x) => <Tema key={x.v} {...x} />)}</View>
      </Riquadro>
      <View style={{ marginTop: 10, paddingHorizontal: 4 }}><Nota>{DINAMICO ? 'Dinamico usa i colori del telefono. ' : ''}Chiaro o scuro segue le impostazioni del telefono.</Nota></View>
      <Etichetta t="Backup" />
      <Riquadro style={s.gruppo}>
        <Voce icon="copia" t="Copia negli appunti" sotto="Dati dei kit, senza le foto" onPress={async () => { await Clipboard.setStringAsync(JSON.stringify({ app: 'modelkit', v: 1, kits })); setMsg('Backup copiato (' + kits.length + ' kit).'); }} />
        <Voce icon="importa" t="Importa da file" sotto="Si unisce ai kit che hai già" onPress={() => void importa()} />
      </Riquadro>
      <View accessibilityLiveRegion="polite" style={{ marginTop: 10, paddingHorizontal: 4 }}><Nota>{msg || 'Il catalogo è già salvato, cifrato, su GitHub: lo stesso del sito.'}</Nota></View>
      <Etichetta t="Accesso" />
      <Riquadro style={s.gruppo}><Voce icon="esci" t="Esci da questo telefono" onPress={() => void esci()} /></Riquadro>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  tema: { borderRadius: 16, gap: 10 },
  gruppo: { padding: 0, overflow: 'hidden' },
});
