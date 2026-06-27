/* ============================================================
   EDITOR — sticker placement, frame/background/filter selection,
   and canvas compositing for the final downloadable photostrip
   ============================================================ */

const Editor = (() => {
  let canvas, ctx;

  function init(){
    canvas = $('#editorCanvas');
    ctx = canvas.getContext('2d');
    buildStickerGrid();
    buildFrameGrid();
    buildBgGrid();
    buildFilterGrid();
    bindTabs();
    bindStickerDrag();
  }

  function buildStickerGrid(){
    const grid = $('#stickerGrid');
    grid.innerHTML = '';
    STICKERS.forEach(s => {
      const btn = document.createElement('button');
      btn.className = 'sticker-item';
      btn.textContent = s;
      btn.addEventListener('click', () => addSticker(s));
      grid.appendChild(btn);
    });
  }

  function buildFrameGrid(){
    const grid = $('#frameGrid');
    grid.innerHTML = '';
    FRAMES.forEach(f => {
      const btn = document.createElement('button');
      btn.className = 'swatch-item' + (STATE.frameColor === f.id ? ' is-active' : '');
      btn.dataset.frame = f.id;
      btn.innerHTML = `<span class="swatch-color-dot" style="background:${f.color}"></span>${f.name}`;
      btn.addEventListener('click', () => {
        STATE.frameColor = f.id;
        $all('.swatch-item', grid).forEach(b => b.classList.toggle('is-active', b === btn));
        render();
      });
      grid.appendChild(btn);
    });
  }

  function buildBgGrid(){
    const grid = $('#bgGrid');
    grid.innerHTML = '';
    BACKGROUNDS.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'swatch-item' + (STATE.backgroundStyle === b.id ? ' is-active' : '');
      btn.textContent = b.name;
      btn.addEventListener('click', () => {
        STATE.backgroundStyle = b.id;
        $all('.swatch-item', grid).forEach(x => x.classList.toggle('is-active', x === btn));
        render();
      });
      grid.appendChild(btn);
    });
  }

  function buildFilterGrid(){
    const grid = $('#filterGrid');
    grid.innerHTML = '';
    FILTERS.forEach(f => {
      const btn = document.createElement('button');
      btn.className = 'swatch-item' + (STATE.filter === f.id ? ' is-active' : '');
      btn.textContent = f.name;
      btn.addEventListener('click', () => {
        STATE.filter = f.id;
        $all('.swatch-item', grid).forEach(x => x.classList.toggle('is-active', x === btn));
        render();
      });
      grid.appendChild(btn);
    });
  }

  function bindTabs(){
    $all('.editor-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        $all('.editor-tab').forEach(t => t.classList.toggle('is-active', t === tab));
        const target = tab.dataset.tab;
        $all('.editor-tab-content').forEach(c => c.classList.toggle('is-active', c.dataset.tabContent === target));
      });
    });
  }

  function addSticker(emoji){
    STATE.placedStickers.push({
      emoji, x: 0.5, y: 0.5, rotation: rand(-15, 15), scale: 1, id: Date.now() + Math.random(),
    });
    render();
    BgFX.playClickSound();
    showToast('Drag the sticker to place it 💫');
  }

  function bindStickerDrag(){
    let dragId = null, startPt = null, startRel = null;

    function onDown(e){
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      const relX = (pt.clientX - rect.left) / rect.width;
      const relY = (pt.clientY - rect.top) / rect.height;

      let closest = null, minDist = 0.08;
      STATE.placedStickers.forEach(s => {
        const d = Math.hypot(s.x - relX, s.y - relY);
        if(d < minDist){ minDist = d; closest = s; }
      });
      if(closest){
        dragId = closest.id;
        startPt = { x: pt.clientX, y: pt.clientY };
        startRel = { x: closest.x, y: closest.y };
      }
    }
    function onMove(e){
      if(!dragId) return;
      e.preventDefault?.();
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      const dx = (pt.clientX - startPt.x) / rect.width;
      const dy = (pt.clientY - startPt.y) / rect.height;
      const s = STATE.placedStickers.find(s => s.id === dragId);
      if(s){
        s.x = clamp(startRel.x + dx, 0.03, 0.97);
        s.y = clamp(startRel.y + dy, 0.03, 0.97);
        render();
      }
    }
    function onUp(){ dragId = null; }

    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);
  }

  /* ---------- background pattern drawing ---------- */
  function drawBackgroundPattern(ctxR, w, h, style){
    ctxR.save();
    const patterns = {
      cloud: () => drawEmojiPattern(ctxR, w, h, '☁️', 0.18),
      hearts: () => drawEmojiPattern(ctxR, w, h, '💕', 0.18),
      stars: () => drawEmojiPattern(ctxR, w, h, '⭐', 0.16),
      flowers: () => drawEmojiPattern(ctxR, w, h, '🌸', 0.18),
      'korean-grid': () => drawGridPattern(ctxR, w, h),
      notebook: () => drawNotebookPattern(ctxR, w, h),
      polaroid: () => {},
    };
    (patterns[style] || patterns.cloud)();
    ctxR.restore();
  }

  function drawEmojiPattern(ctxR, w, h, emoji, opacity){
    ctxR.globalAlpha = opacity;
    ctxR.font = `${Math.round(w * 0.09)}px sans-serif`;
    ctxR.textAlign = 'center';
    const step = w * 0.26;
    let row = 0;
    for(let y = step * 0.5; y < h; y += step){
      const offset = (row % 2 === 0) ? 0 : step / 2;
      for(let x = offset + step * 0.3; x < w; x += step){
        ctxR.fillText(emoji, x, y);
      }
      row++;
    }
    ctxR.globalAlpha = 1;
  }

  function drawGridPattern(ctxR, w, h){
    ctxR.strokeStyle = 'rgba(255,140,180,0.15)';
    ctxR.lineWidth = 1;
    const step = w * 0.08;
    for(let x = 0; x <= w; x += step){
      ctxR.beginPath(); ctxR.moveTo(x, 0); ctxR.lineTo(x, h); ctxR.stroke();
    }
    for(let y = 0; y <= h; y += step){
      ctxR.beginPath(); ctxR.moveTo(0, y); ctxR.lineTo(w, y); ctxR.stroke();
    }
  }

  function drawNotebookPattern(ctxR, w, h){
    ctxR.strokeStyle = 'rgba(150,170,220,0.25)';
    ctxR.lineWidth = 1.2;
    const step = h * 0.045;
    for(let y = step; y <= h; y += step){
      ctxR.beginPath(); ctxR.moveTo(0, y); ctxR.lineTo(w, y); ctxR.stroke();
    }
    ctxR.strokeStyle = 'rgba(255,140,180,0.3)';
    ctxR.lineWidth = 1.5;
    ctxR.beginPath(); ctxR.moveTo(w * 0.1, 0); ctxR.lineTo(w * 0.1, h); ctxR.stroke();
  }

  function getFrameHex(id){
    const f = FRAMES.find(f => f.id === id);
    return f ? f.color : '#FF8FB8';
  }

  function getFilterCss(id){
    const f = FILTERS.find(f => f.id === id);
    return f ? f.css : 'none';
  }

  function getFrameHexSoft(id){
    const map = {
      pink: '#FFF1F6', cream: '#FFEFE2', lavender: '#F3EEFF', blue: '#EEF7FF', white: '#FFFFFF',
    };
    return map[id] || '#FFF1F6';
  }

  function roundRectPath(ctxR, x, y, w, h, r){
    ctxR.beginPath();
    ctxR.moveTo(x + r, y);
    ctxR.arcTo(x + w, y, x + w, y + h, r);
    ctxR.arcTo(x + w, y + h, x, y + h, r);
    ctxR.arcTo(x, y + h, x, y, r);
    ctxR.arcTo(x, y, x + w, y, r);
    ctxR.closePath();
  }

  function drawCoverImg(ctxR, img, x, y, w, h, radius){
    ctxR.save();
    roundRectPath(ctxR, x, y, w, h, radius);
    ctxR.clip();
    const ir = img.width / img.height;
    const tr = w / h;
    let sx, sy, sw, sh;
    if(ir > tr){ sh = img.height; sw = sh * tr; sx = (img.width - sw)/2; sy = 0; }
    else { sw = img.width; sh = sw / tr; sx = 0; sy = (img.height - sh)/2; }
    ctxR.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctxR.restore();
  }

  /* ---------- main render: composite photostrip + frame + bg + filter + stickers ---------- */
  let cachedImages = null;

  async function loadImages(){
    if(cachedImages) return cachedImages;
    cachedImages = await Promise.all(STATE.photos.map(src => new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.src = src;
    })));
    return cachedImages;
  }

  async function render(){
    const images = await loadImages();
    const w = CONFIG.STRIP_PHOTO_W;
    const h = CONFIG.STRIP_PHOTO_H;
    const gutter = CONFIG.STRIP_GUTTER;
    const pad = CONFIG.STRIP_PADDING * 1.6;

    const totalW = w + pad * 2;
    const totalH = (h * CONFIG.TOTAL_FRAMES) + gutter * (CONFIG.TOTAL_FRAMES - 1) + pad * 2 + 70;

    canvas.width = totalW;
    canvas.height = totalH;

    ctx.clearRect(0,0,totalW, totalH);
    ctx.fillStyle = getFrameHexSoft(STATE.frameColor);
    roundRectPath(ctx, 0, 0, totalW, totalH, 28);
    ctx.fill();

    drawBackgroundPattern(ctx, totalW, totalH, STATE.backgroundStyle);

    ctx.lineWidth = 6;
    ctx.strokeStyle = getFrameHex(STATE.frameColor);
    roundRectPath(ctx, 4, 4, totalW - 8, totalH - 8, 24);
    ctx.stroke();

    ctx.filter = getFilterCss(STATE.filter);
    images.forEach((img, i) => {
      const y = pad + i * (h + gutter);
      drawCoverImg(ctx, img, pad, y, w, h, 14);
    });
    ctx.filter = 'none';

    if(STATE.backgroundStyle === 'polaroid'){
      images.forEach((img, i) => {
        const y = pad + i * (h + gutter);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 8;
        roundRectPath(ctx, pad, y, w, h, 14);
        ctx.stroke();
      });
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#5B4B5A';
    ctx.font = `600 ${Math.round(w*0.075)}px 'Jua', sans-serif`;
    ctx.fillText('Our Cute Photobooth ❤️', totalW/2, totalH - 28);

    STATE.placedStickers.forEach(s => {
      ctx.save();
      const sx = s.x * totalW;
      const sy = s.y * totalH;
      ctx.translate(sx, sy);
      ctx.rotate(s.rotation * Math.PI/180);
      ctx.font = `${Math.round(w * 0.13 * s.scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.emoji, 0, 0);
      ctx.restore();
    });
  }

  function getCanvas(){ return canvas; }

  function reset(){
    STATE.placedStickers = [];
    STATE.frameColor = 'pink';
    STATE.backgroundStyle = 'cloud';
    STATE.filter = 'none';
    cachedImages = null;
  }

  return { init, render, getCanvas, reset };
})();
