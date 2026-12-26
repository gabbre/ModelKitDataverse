import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { engine, passaggio } from '../lib/app';
import { findByUrl, isKitUrl, isScalemates, type Scheda } from '../lib/kit';
import { Btn, IconBtn, Nota } from '../ui/base';
import { useTema } from '../ui/tema';

// Legge la scheda aperta: stessa logica del bookmarklet del sito.
const LEGGI = `(function(){try{
var q=function(s){return document.querySelector(s)},d=(q('meta[name=description]')||{}).content||'';
var ln=[].slice.call(document.querySelectorAll('h2')).map(function(e){return e.textContent.trim()}).filter(function(t){return t.indexOf('·')>-1})[0]||'';
var p=ln.split('·').map(function(s){return s.trim()}),h=q('h1'),m=(p[2]||'').match(/(\\d+):(\\d+)/)||d.match(/scale (\\d+):(\\d+)/i);
var im=q('img[alt^=Boxart]'),ph='';
try{if(im&&im.naturalWidth){var f=Math.min(1,700/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');
cv.width=Math.round(im.naturalWidth*f);cv.height=Math.round(im.naturalHeight*f);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);ph=cv.toDataURL('image/jpeg',.8)}}catch(e){}
window.ReactNativeWebView.postMessage(JSON.stringify({url:location.origin+location.pathname,brand:p[0]||'',code:p[1]||'',
name:h?h.textContent.trim().replace(/\\s+/g,' '):document.title,scale:m?m[1]+'/'+m[2]:'',photo:ph}));
}catch(e){window.ReactNativeWebView.postMessage('{}')}})();true;`;

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export default function Scalemates() {
  const { url, q } = useLocalSearchParams<{ url?: string; q?: string }>();
  const { c } = useTema(), i = useSafeAreaInsets();
  const [start] = useState(() => (isKitUrl(url) ? url! : q
    ? 'https://www.scalemates.com/search.php?fkSECTION%5B%5D=Kits&q=' + encodeURIComponent(q.endsWith('*') ? q : q + '*')
    : 'https://www.scalemates.com/search.php'));
  const web = useRef<WebView<object>>(null), chiesto = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState({ url: start, back: false, loading: true }), [msg, setMsg] = useState(''), [errore, setErrore] = useState(false);
  const kit = !errore && isKitUrl(page.url), esiste = kit && !passaggio.perModulo ? findByUrl(engine.get().kits, page.url) : undefined;

  useEffect(() => {
    if (!page.back) return;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { web.current?.goBack(); return true; });
    return () => h.remove();
  }, [page.back]);

  useEffect(() => () => { if (chiesto.current) clearTimeout(chiesto.current); }, []);
  const leggi = () => {
    if (chiesto.current) clearTimeout(chiesto.current);
    setMsg('Leggo la scheda…');
    chiesto.current = setTimeout(() => { chiesto.current = null; setMsg('La scheda non risponde: ricarica la pagina e riprova.'); }, 8000);
    web.current?.injectJavaScript(LEGGI);
  };
  const ricevi = (testo: string, da: string) => {
    // si accetta solo la risposta alla nostra richiesta, da una pagina di Scalemates
    if (!chiesto.current || !isScalemates(da)) return;
    clearTimeout(chiesto.current); chiesto.current = null;
    let d: Record<string, unknown>;
    try { d = JSON.parse(testo); } catch { return setMsg('Non riesco a leggere questa scheda.'); }
    if (!isKitUrl(str(d.url))) return setMsg('Non riesco a leggere questa scheda.');
    const s: Scheda = { url: str(d.url), brand: str(d.brand), code: str(d.code), name: str(d.name), scale: str(d.scale), photo: /^data:image\/jpeg;base64,/.test(str(d.photo)) ? str(d.photo) : undefined };
    if (passaggio.perModulo) { passaggio.perModulo(s); passaggio.perModulo = null; router.back(); } else { passaggio.bozza = s; router.replace('/modifica'); }
  };

  return (
    <View style={{ flex: 1 }}>
      <WebView<object> ref={web} source={{ uri: start }} style={{ flex: 1 }} originWhitelist={['https://*']} setSupportMultipleWindows={false} allowFileAccess={false}
        onNavigationStateChange={(n) => { setMsg(''); setPage({ url: n.url, back: n.canGoBack, loading: !!n.loading }); }}
        onMessage={(e) => ricevi(e.nativeEvent.data, e.nativeEvent.url)}
        onLoadStart={() => setErrore(false)} onError={() => setErrore(true)}
        renderError={() => <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, backgroundColor: c.bg }}>
          <Nota>Pagina non raggiungibile: controlla la connessione.</Nota>
          <Btn t="Riprova" onPress={() => web.current?.reload()} />
        </View>} />
      <View style={{ padding: 12, paddingBottom: i.bottom + 12, gap: 8, backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.border }}>
        <Nota>{errore ? 'Scalemates non si apre.' : msg || (esiste ? 'Questo kit è già nel catalogo.' : kit ? (page.loading ? 'Carico la scheda…' : 'Scheda pronta.') : 'Cerca il kit e apri la sua scheda.')}</Nota>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconBtn n="indietro" label="Pagina precedente" disabled={!page.back} onPress={() => web.current?.goBack()} />
          {esiste
            ? <Btn t="Apri il kit" kind="primary" style={{ flex: 1 }} onPress={() => router.replace({ pathname: '/kit/[id]', params: { id: esiste.id } })} />
            : <Btn t={passaggio.perModulo ? 'Usa questi dati' : 'Aggiungi al catalogo'} icon="plus" kind="primary" disabled={!kit || page.loading} style={{ flex: 1 }}
              onPress={leggi} />}
        </View>
      </View>
    </View>
  );
}
