// Esegue la cifratura vera del sito (presa da ../../index.html) per verificare che l'app sia compatibile.
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const from = html.indexOf('const b64=s=>'), to = html.indexOf('async function gh(');
if (from < 0 || to < 0) throw new Error('index.html e’ cambiato: aggiorna test/sito.mjs');
export const sito = new Function(html.slice(from, to) + `
return {b64,B,derive,sha256,
 setup(salt,iter){SALT=b64(salt);ITER=iter}, setKey(k){KEY=k}, encBin, decBin}`)();
