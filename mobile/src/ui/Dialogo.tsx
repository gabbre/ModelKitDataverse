import { useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Btn } from './base';
import { useTema } from './tema';

interface Domanda { titolo: string; testo?: string; ok: string; annulla?: string; pericolo?: boolean; risposta: (si: boolean) => void }
let corrente: Domanda | null = null;
const ascolta = new Set<() => void>();
const set = (d: Domanda | null) => { corrente = d; ascolta.forEach((f) => f()); };

/** Finestra di conferma; true se si preme il pulsante principale. */
export const chiedi = (d: Omit<Domanda, 'risposta'>) => new Promise<boolean>((risposta) => {
  corrente?.risposta(false);
  set({ ...d, risposta });
});

/** Va messa una volta sola, sopra tutte le schermate. */
export function Dialogo() {
  const { c } = useTema(), d = useSyncExternalStore((f) => { ascolta.add(f); return () => { ascolta.delete(f); }; }, () => corrente, () => corrente);
  if (!d) return null;
  const chiudi = (si: boolean) => { set(null); d.risposta(si); };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => chiudi(false)} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <Pressable accessibilityLabel="Chiudi" onPress={() => chiudi(false)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,.4)' }]} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, borderRadius: 28, padding: 24, backgroundColor: c.container }}>
          <Text accessibilityRole="header" style={{ color: c.text, fontSize: 24, lineHeight: 30 }}>{d.titolo}</Text>
          {!!d.testo && <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22, marginTop: 14 }}>{d.testo}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 4, marginTop: 20 }}>
            {!!d.annulla && <Btn t={d.annulla} kind="text" onPress={() => chiudi(false)} />}
            <Btn t={d.ok} kind={d.pericolo ? 'textDanger' : 'text'} onPress={() => chiudi(true)} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
