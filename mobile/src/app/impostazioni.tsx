import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useCatalog } from '../lib/app';
import { parseBackup } from '../lib/kit';
import { readText } from '../lib/storage';
import { Btn, Nota, Scelta } from '../ui/base';
import { useTema } from '../ui/tema';
import { TEMI } from '../ui/temi';

export default function Impostazioni() {
  const { c, tema, setTema } = useTema(), i = useSafeAreaInsets(), { kits, pending } = useCatalog();
  const [msg, setMsg] = useState('');
  const titolo = (t: string) => <Text accessibilityRole="header" style={{ color: c.text, fontSize: 18, fontWeight: '700', marginTop: 28, marginBottom: 6 }}>{t}</Text>;

  const importa = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'] });
      if (r.canceled) return;
      const arr = parseBackup(await readText(r.assets[0].uri));
      if (!arr?.length) return setMsg('Questo file non è un backup valido.');
      const nuovi = arr.filter((k) => !kits.some((x) => x.id === k.id)).length;
      Alert.alert('Importare ' + arr.length + ' kit?', nuovi + ' nuovi. Gli altri ' + (arr.length - nuovi) + ' sostituiscono la versione attuale nel catalogo.', [
        { text: 'Annulla', style: 'cancel' },
        { text: 'Importa', onPress: () => void engine.importKits(arr).then(() => setMsg('Importati ' + arr.length + ' kit.')).catch(() => setMsg('Importazione non riuscita.')) },
      ]);
    } catch { setMsg('Non riesco a leggere il file.'); }
  };
  const esci = () => Alert.alert('Uscire?', (pending ? 'ATTENZIONE: ' + pending + ' modifiche non ancora inviate andranno perse. ' : '') + 'Per rientrare servirà la password.', [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Esci', style: 'destructive', onPress: () => void engine.logout() },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: i.bottom + 24 }}>
      <Scelta label="Tema (chiaro o scuro segue il telefono)" value={tema} onChange={setTema} items={Object.entries(TEMI).map(([v, t]) => ({ v, t: t.nome }))} />
      {titolo('Backup')}
      <Nota>Il catalogo è salvato cifrato su GitHub, lo stesso del sito. Il backup contiene i dati dei kit, non le foto.</Nota>
      <View style={{ gap: 10, marginTop: 12 }}>
        <Btn t="Copia backup negli appunti" onPress={async () => { await Clipboard.setStringAsync(JSON.stringify({ app: 'modelkit', v: 1, kits })); setMsg('Backup copiato (' + kits.length + ' kit).'); }} />
        <Btn t="Importa da file…" onPress={() => void importa()} />
        {!!msg && <Nota>{msg}</Nota>}
      </View>
      {titolo('Accesso')}
      <Btn t="Esci da questo telefono" kind="danger" onPress={esci} />
    </ScrollView>
  );
}
