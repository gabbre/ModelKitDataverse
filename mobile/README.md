# Model Kit: app Android

App nativa (React Native + Expo) per lo stesso catalogo del sito: legge e scrive i file cifrati nel ramo `dati`,
con la stessa password. Funziona anche offline: le modifiche restano in coda e partono quando torna la rete.

- `src/app/`: schermate; `src/ui/`: tema e componenti
- `src/lib/engine.ts`: accesso, catalogo, coda di salvataggio e foto; `src/lib/kit.ts`: regole dei kit
- `modules/mk-native/`: codice Kotlin per cifratura, ritaglio dei bordi bianchi e testo ricevuto da «Condividi»

Se cambia il formato dei dati in `index.html` va cambiato anche qui: `npm test` confronta l'app con il codice di
cifratura del sito.

```sh
npm install
npm test && npm run typecheck
npm run web                                   # anteprima nel browser (senza Scalemates)
MK_KEY_PASS=… scripts/apk.sh chiave.jks model-kit.apk
```

Per ogni nuova versione aumenta `version` e `android.versionCode` in `app.json`. La chiave di firma non va mai messa nel
repository, che è pubblico.
