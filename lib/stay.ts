// Dil değişince kişi sayfada durduğu yerde kalır: hangi bölümde, bölümün neresinde olduğu öbür dildeki sayfaya taşınır.
export const LEAVE = "gren:leave";
const KEY = "gren:stay";
const parts = () => [...document.querySelectorAll<HTMLElement>("main>*,footer")];
export function leave() {
  dispatchEvent(new Event(LEAVE));
  const all = parts(), line = innerHeight * 0.3, i = Math.max(0, all.findIndex((e) => e.getBoundingClientRect().bottom > line)), r = all[i].getBoundingClientRect();
  sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), y: scrollY, i, n: all.length, f: (line - r.top) / r.height, open: [...document.querySelectorAll("details")].map((d) => d.open) }));
}
/** Önce geri tuşu: ana sayfada kalınan yer açılır. Sonra dil değişimi: sayfa çizilirken çalışır, başa sıçrama görünmez. Görseller yerleşince yer bir kez daha ayarlanır; kişi bu arada kaydırdıysa dokunulmaz. */
export const STAY = `try{(function(){if(history.scrollRestoration!=="manual")return;var k="gren:y"+location.pathname,y=+sessionStorage.getItem(k);addEventListener("pagehide",function(){sessionStorage.setItem(k,scrollY)});if(!y||performance.getEntriesByType("navigation")[0].type!=="back_forward")return;function go(){scrollTo({top:y,behavior:"instant"})}go();addEventListener("load",go)})()}catch(e){}try{(function(){var s=JSON.parse(sessionStorage.getItem("${KEY}"));sessionStorage.removeItem("${KEY}");if(!s||Date.now()-s.t>1e4||s.y<8)return;var d=document,at=-1;d.querySelectorAll("details").forEach(function(e,i){e.open=!!s.open[i]});function go(){if(at>=0&&Math.abs(scrollY-at)>2)return;var a=d.querySelectorAll("main>*,footer"),e=a[s.i],r=e.getBoundingClientRect();scrollTo({top:a.length===s.n?scrollY+r.top+r.height*s.f-innerHeight*.3:s.y,behavior:"instant"});at=scrollY}go();addEventListener("load",function(){go();setTimeout(go,250)})})()}catch(e){}`;
