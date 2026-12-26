# Model Kit: app Android

App nativa (React Native + Expo) per lo stesso catalogo del sito: legge e scrive i file cifrati nel ramo `dati`,
con la stessa password. Funziona anche offline: le modifiche restano in coda e partono quando torna la rete.

- `src/app/`: schermate; `src/ui/`: componenti Material 3 e colori (`temi.ts` dal sito, `ruoli.ts` li adatta)
- `src/lib/engine.ts`: accesso, catalogo, coda di salvataggio e foto; `src/lib/kit.ts`: regole dei kit
- `modules/mk-native/`: codice Kotlin per cifratura, ritaglio dei bordi bianchi e testo ricevuto da «Condividi»

Se cambia il formato dei dati in `index.html` va cambiato anche qui: `npm test` confronta l'app con il codice di
cifratura del sito.

```sh
npm install
npm test && npm run typecheck
npm run web                                   # anteprima nel browser (senza Scalemates)
scripts/compila.sh && MK_KEY_PASS=… scripts/firma.sh chiave.jks model-kit.apk
```

## Nuove versioni

Aumenta `version` e `android.versionCode` in `app.json`. Quando la modifica arriva in `main`, GitHub Actions
(`.github/workflows/app-android.yml`) prova, compila, firma e pubblica la release `app-v<versione>`. Se quella
versione è già pubblicata non fa nulla.

Servono due Secrets nel repository: `MK_KEYSTORE_BASE64` (il file `.jks` in base64) e `MK_KEY_PASS` (la password).
La chiave non va mai messa tra i file: il repository è pubblico.
