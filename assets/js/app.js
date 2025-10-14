/* app.js – generaatori loogika: <picture> + lazyload + ratio */
(function(){
  const $ = (sel, ctx=document) => ctx.querySelector(sel);
  const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

  // Dymmies Data – loo n "fake" pildiobjekti
  function makeDummyItems(n){
    return Array.from({length:n}).map((_,i)=>{
      const seed = `dymmies-${Date.now()}-${i}`;
      const w = 1200, h = 800;
      // Allikad: webp ja jpg erinevate laiustega
      const sizes = [400, 800, 1200];
      const webp = sizes.map(s=>`https://picsum.photos/seed/${seed}/${s}/${Math.round(s*0.66)}.webp ${s}w`).join(', ');
      const jpg  = sizes.map(s=>`https://picsum.photos/seed/${seed}/${s}/${Math.round(s*0.66)}.jpg ${s}w`).join(', ');
      const caption = `Dymmies ${i+1} – seed ${seed.slice(0,10)}`;
      return {webp, jpg, alt: caption, placeholder:`https://picsum.photos/seed/${seed}/32/20`};
    });
  }

  // Lazyload: IntersectionObserver
  const onIntersect = (entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const pic = entry.target;
      const img = pic.querySelector('img[data-src]');
      const srcsetWebp = pic.querySelector('source[type="image/webp"]');
      const srcsetJpg  = pic.querySelector('source[type="image/jpeg"]');
      if (srcsetWebp && srcsetWebp.dataset.srcset) srcsetWebp.srcset = srcsetWebp.dataset.srcset;
      if (srcsetJpg && srcsetJpg.dataset.srcset) srcsetJpg.srcset = srcsetJpg.dataset.srcset;
      if (img){
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      }
      obs.unobserve(pic);
    });
  };
  const io = ('IntersectionObserver' in window) ? new IntersectionObserver(onIntersect, {rootMargin:'200px'}) : null;

  function buildFigure(item, ratio, showCaption){
    const fig = document.createElement('figure');
    fig.className = 'figure';
    fig.style.setProperty('--ratio', ratio);
    // media wrapper
    const media = document.createElement('div');
    media.className = 'media';
    // picture
    const picture = document.createElement('picture');
    const sWebp = document.createElement('source');
    sWebp.type = 'image/webp'; sWebp.setAttribute('data-srcset', item.webp);
    const sJpg = document.createElement('source');
    sJpg.type  = 'image/jpeg'; sJpg.setAttribute('data-srcset', item.jpg);
    const img = document.createElement('img');
    img.loading = 'lazy'; img.decoding = 'async';
    img.alt = item.alt;
    img.width = 1200; img.height = 800; // aidata CLS-ile
    img.src = item.placeholder; // pisipilt/blur
    img.setAttribute('data-src', item.jpg.split(' ')[0]); // vaikimisi jpg 400w
    picture.appendChild(sWebp); picture.appendChild(sJpg); picture.appendChild(img);
    media.appendChild(picture);
    fig.appendChild(media);
    if (showCaption){
      const cap = document.createElement('figcaption');
      cap.textContent = item.alt;
      fig.appendChild(cap);
    }
    // Lazy observe
    if (io) io.observe(picture); else { // ilma IO: laadime kohe
      sWebp.srcset = sWebp.dataset.srcset;
      sJpg.srcset  = sJpg.dataset.srcset;
      img.src = img.dataset.src;
    }
    return fig;
  }

  function renderGallery(root, opts){
    const total = opts.cols * opts.rows;
    root.style.setProperty('--gap', opts.gap + 'px');
    root.classList.add('gallery','grid');
    root.style.gap = `var(--gap)`;
    // grid columns vastavalt valikule
    root.style.gridTemplateColumns = `repeat(${opts.cols}, 1fr)`;
    const data = makeDummyItems(total);
    root.innerHTML = '';
    data.forEach(d => root.appendChild(buildFigure(d, opts.ratio, opts.captions)));
  }

  function escapeHtml(str){return str.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]))}

  function snapshotHTML(root){
    // genereeri HTML-kood väljavõtteks
    const clone = root.cloneNode(true);
    // asendame data-* reaalseks, et kasutaja saaks copy-paste'ida
    clone.querySelectorAll('source[data-srcset]').forEach(s => {
      s.setAttribute('srcset', s.getAttribute('data-srcset'));
      s.removeAttribute('data-srcset');
    });
    clone.querySelectorAll('img[data-src]').forEach(img => {
      img.setAttribute('src', img.getAttribute('data-src'));
      img.removeAttribute('data-src');
    });
    return clone.innerHTML.trim();
  }

  // UI sidumine
  const gallery = $('#gallery');
  const example = $('#example');
  const controls = {
    cols: $('#cols'),
    rows: $('#rows'),
    ratio: $('#ratio'),
    gap: $('#gap'),
    maxw: $('#maxw'),
    captions: $('#captions'),
    gen: $('#gen'),
    copy: $('#copy'),
    colsVal: $('#colsVal'),
    rowsVal: $('#rowsVal'),
    code: $('#code')
  };

  // esmane render
  renderGallery(gallery, {cols:3, rows:3, ratio:'16/9', gap:12, captions:true});
  renderGallery(example, {
    cols: Number(example.dataset.cols||4),
    rows: Number(example.dataset.rows||2),
    ratio: example.dataset.ratio || '3/2',
    gap: Number(example.dataset.gap||10),
    captions: true
  });
  controls.code.textContent = escapeHtml(snapshotHTML(gallery));

  controls.cols.addEventListener('input', e => controls.colsVal.textContent = e.target.value);
  controls.rows.addEventListener('input', e => controls.rowsVal.textContent = e.target.value);

  controls.gen.addEventListener('click', () => {
    const opts = {
      cols: Number(controls.cols.value),
      rows: Number(controls.rows.value),
      ratio: controls.ratio.value,
      gap: Number(controls.gap.value),
      captions: controls.captions.checked
    };
    renderGallery(gallery, opts);
    controls.code.textContent = escapeHtml(snapshotHTML(gallery));
  });

  controls.copy.addEventListener('click', async () => {
    const html = snapshotHTML(gallery);
    try{
      await navigator.clipboard.writeText(html);
      controls.copy.textContent = 'Kopeeritud!';
      setTimeout(()=>controls.copy.textContent='Kopeeri HTML', 1200);
    }catch(e){
      const pre = document.createElement('textarea'); pre.value = html;
      document.body.appendChild(pre); pre.select(); document.execCommand('copy'); pre.remove();
    }
  });
})();
