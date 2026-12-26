import { Image } from 'expo-image';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Switch, Text, View } from 'react-native';
import { engine, useCatalog } from '../lib/app';
import { Btn, Campo } from './base';
import { useTema } from './tema';

export function Accesso() {
  const { c } = useTema(), { status } = useCatalog();
  const [pw, setPw] = useState(''), [ricorda, setRicorda] = useState(true), [msg, setMsg] = useState(''), [wait, setWait] = useState(false);
  const entra = async () => {
    if (wait) return;
    setWait(true); setMsg('Controllo…');
    const e = await engine.login(pw, ricorda);
    // se l'accesso riesce questa schermata sparisce da sola
    if (e) { setMsg(e); setWait(false); }
  };
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <Image source={require('../../assets/icon.png')} style={{ width: 96, height: 96, borderRadius: 22, alignSelf: 'center' }} />
          <Text accessibilityRole="header" style={{ color: c.text, fontSize: 24, fontWeight: '800', textAlign: 'center', marginTop: 16 }}>Model Kit Dataverse</Text>
          <Campo label="Password" secureTextEntry autoCapitalize="none" autoComplete="current-password" value={pw} onChangeText={setPw} onSubmitEditing={entra} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 14 }}>
            <Text style={{ color: c.text, fontSize: 15 }}>Ricorda su questo telefono</Text>
            <Switch accessibilityLabel="Ricorda su questo telefono" value={ricorda} onValueChange={setRicorda} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.surface} />
          </View>
          <Btn t="Entra" kind="primary" onPress={entra} disabled={wait} />
          <Text accessibilityLiveRegion="polite" style={{ color: wait ? c.muted : c.danger, textAlign: 'center', marginTop: 14, minHeight: 22 }}>{msg || status}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
