/* analytics.js – minimaalne analüütika stub */
(function(){
  const sessionId = Math.random().toString(36).slice(2);
  function log(event, data={}){
    const payload = {t: Date.now(), s: sessionId, e: event, ...data};
    console.debug('[analytics]', payload);
  }
  log('pageview', {path: location.pathname});
  document.addEventListener('click', e=>{
    const a = e.target.closest('a,button');
    if(a) log('click', {text: (a.textContent||'').trim().slice(0,40)});
  });
})();