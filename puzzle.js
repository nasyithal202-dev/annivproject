/* ============================================================
   PUZZLE — vertical photostrip jigsaw assembly
   Builds a composite photostrip image, slices it into pieces
   (grid-based, sized by difficulty), shuffles them into a tray,
   and lets the user drag pieces onto a board with magnet-snap.
   ============================================================ */

const Puzzle = (() => {
  let stripCanvas;       // offscreen canvas holding the full assembled photostrip
  let pieces = [];        // {id, row, col, correctX, correctY, w, h, el, locked}
  let totalPieces = 0;
  let lockedCount = 0;
  let boardRect, trayRect;
  let cols, rows;
  let onCompleteCb = null;

  const SNAP_THRESHOLD = 26; // px tolerance for snapping into place

  function buildStripCanvas(){
    const c = document.createElement('canvas');
    const w = CONFIG.STRIP_PHOTO_W;
    const h = CONFIG.STRIP_PHOTO_H;
    const gutter = CONFIG.STRIP_GUTTER;
    const pad = CONFIG.STRIP_PADDING;
    c.width = w + pad * 2;
    c.height = (h * CONFIG.TOTAL_FRAMES) + gutter * (CONFIG.TOTAL_FRAMES - 1) + pad * 2;
    const ctx = c.getContext('2d');

    // background strip (cream/white card)
    ctx.fillStyle = '#FFFDF9';
    roundRect(ctx, 0, 0, c.width, c.height, 24);
    ctx.fill();

    let loaded = 0;
    return new Promise(resolve => {
      STATE.photos.forEach((src, i) => {
        const img = new Image();
        img.onload = () => {
          const y = pad + i * (h + gutter);
          // cover-fit draw
          drawCover(ctx, img, pad, y, w, h, 18);
          loaded++;
          if(loaded === STATE.photos.length){
            stripCanvas = c;
            resolve(c);
          }
        };
        img.src = src;
      });
    });
  }

  function roundRect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCover(ctx, img, x, y, w, h, radius){
    ctx.save();
    roundRect(ctx, x, y, w, h, radius);
    ctx.clip();
    const ir = img.width / img.height;
    const tr = w / h;
    let sx, sy, sw, sh;
    if(ir > tr){ sh = img.height; sw = sh * tr; sx = (img.width - sw)/2; sy = 0; }
    else { sw = img.width; sh = sw / tr; sx = 0; sy = (img.height - sh)/2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  /* ---- choose grid dimensions for a target piece count, fitting strip's aspect ---- */
  function computeGrid(targetCount, stripW, stripH){
    // try to keep pieces close to square; strip is tall+narrow
    let best = { cols: 2, rows: Math.ceil(targetCount/2), diff: Infinity };
    for(let c = 2; c <= 8; c++){
      const r = Math.round(targetCount / c);
      if(r < 2) continue;
      const pieceW = stripW / c;
      const pieceH = stripH / r;
      const aspectDiff = Math.abs(pieceW - pieceH);
      const countDiff = Math.abs((c * r) - targetCount);
      const score = countDiff * 1000 + aspectDiff;
      if(score < best.diff){
        best = { cols: c, rows: r, diff: score };
      }
    }
    return best;
  }

  async function setup(boardEl, trayEl, pieceCount, onComplete){
    onCompleteCb = onComplete;
    boardEl.innerHTML = '';
    trayEl.innerHTML = '';
    pieces = [];
    lockedCount = 0;
    $('#puzzleCompleteBanner').hidden = true;
    gsap.set('#puzzleCompleteBanner', { opacity: 0, scale: 0.7 });
    updatePuzzleProgress(0);

    await buildStripCanvas();

    const grid = computeGrid(pieceCount, stripCanvas.width, stripCanvas.height);
    cols = grid.cols; rows = grid.rows;
    totalPieces = cols * rows;

    boardRect = boardEl.getBoundingClientRect();
    const boardAspect = stripCanvas.width / stripCanvas.height;

    // size the rendered puzzle to fit board height, centered
    let renderH = boardRect.height - 24;
    let renderW = renderH * boardAspect;
    if(renderW > boardRect.width - 24){
      renderW = boardRect.width - 24;
      renderH = renderW / boardAspect;
    }
    const offsetX = (boardRect.width - renderW) / 2;
    const offsetY = (boardRect.height - renderH) / 2;

    const pieceW = renderW / cols;
    const pieceH = renderH / rows;

    const dataUrl = stripCanvas.toDataURL('image/jpeg', 0.9);

    let idCounter = 0;
    const pieceList = [];
    for(let row = 0; row < rows; row++){
      for(let col = 0; col < cols; col++){
        pieceList.push({ id: idCounter++, row, col });
      }
    }
    // shuffle order for tray placement
    const shuffled = [...pieceList].sort(() => Math.random() - 0.5);

    trayRect = trayEl.getBoundingClientRect();
    const trayPieceSize = Math.min(64, trayRect.height - 16);

    shuffled.forEach((p, idx) => {
      const el = document.createElement('div');
      el.className = 'puzzle-piece';
      el.style.width = trayPieceSize + 'px';
      el.style.height = trayPieceSize + 'px';
      el.style.backgroundImage = `url(${dataUrl})`;
      el.style.backgroundSize = `${renderW * (trayPieceSize/pieceW)}px ${renderH * (trayPieceSize/pieceH)}px`;
      el.style.backgroundPosition = `-${p.col * pieceW * (trayPieceSize/pieceW)}px -${p.row * pieceH * (trayPieceSize/pieceH)}px`;

      // scatter within tray horizontally
      const x = 10 + idx * (trayPieceSize + 8);
      el.style.left = x + 'px';
      el.style.top = ((trayRect.height - trayPieceSize) / 2) + 'px';

      trayEl.style.width = Math.max(trayRect.width, x + trayPieceSize + 20) + 'px';

      const pieceData = {
        id: p.id, row: p.row, col: p.col,
        correctX: offsetX + p.col * pieceW,
        correctY: offsetY + p.row * pieceH,
        w: pieceW, h: pieceH,
        trayW: trayPieceSize, trayH: trayPieceSize,
        renderW, renderH, dataUrl,
        el, locked: false,
        homeLeft: x, homeTop: (trayRect.height - trayPieceSize) / 2,
        inTray: true,
      };
      el.dataset.pieceId = p.id;
      pieces.push(pieceData);
      trayEl.appendChild(el);
      makeDraggable(pieceData, boardEl, trayEl);
    });
  }

  function makeDraggable(piece, boardEl, trayEl){
    const el = piece.el;
    let startX, startY, origLeft, origTop, dragging = false;
    let currentParent = trayEl;

    function pointerDown(e){
      if(piece.locked) return;
      dragging = true;
      el.classList.add('is-dragging');
      const pt = e.touches ? e.touches[0] : e;
      startX = pt.clientX; startY = pt.clientY;
      const r = el.getBoundingClientRect();
      const parentR = currentParent.getBoundingClientRect();
      origLeft = r.left - parentR.left;
      origTop = r.top - parentR.top;
      document.addEventListener('mousemove', pointerMove);
      document.addEventListener('mouseup', pointerUp);
      document.addEventListener('touchmove', pointerMove, { passive: false });
      document.addEventListener('touchend', pointerUp);
    }

    function pointerMove(e){
      if(!dragging) return;
      e.preventDefault?.();
      const pt = e.touches ? e.touches[0] : e;

      if(el.dataset.reparented !== 'true'){
        // move element into the boardWrap with absolute positioning matching current visual position
        const wrap = piece.el.closest('.puzzle-board-wrap');
        const wrapRect = wrap.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        wrap.appendChild(el);
        el.style.position = 'absolute';
        el.style.left = (elRect.left - wrapRect.left) + 'px';
        el.style.top = (elRect.top - wrapRect.top) + 'px';
        el.dataset.reparented = 'true';
        startX = pt.clientX; startY = pt.clientY;
        origLeft = elRect.left - wrapRect.left;
        origTop = elRect.top - wrapRect.top;
        return;
      }

      el.style.left = (origLeft + (pt.clientX - startX)) + 'px';
      el.style.top = (origTop + (pt.clientY - startY)) + 'px';
    }

    function pointerUp(){
      if(!dragging) return;
      dragging = false;
      el.classList.remove('is-dragging');
      document.removeEventListener('mousemove', pointerMove);
      document.removeEventListener('mouseup', pointerUp);
      document.removeEventListener('touchmove', pointerMove);
      document.removeEventListener('touchend', pointerUp);

      const board = $('#puzzleBoard');
      const boardR = board.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();

      const elBoardX = elRect.left - boardR.left;
      const elBoardY = elRect.top - boardR.top;

      const targetW = piece.w;
      const targetH = piece.h;

      const dist = Math.hypot(elBoardX - piece.correctX, elBoardY - piece.correctY);

      if(dist < SNAP_THRESHOLD * 1.8){
        snapPieceIntoBoard(piece, board, targetW, targetH);
      } else {
        returnPieceToTray(piece, trayEl);
      }
      el.dataset.reparented = 'false';
    }

    el.addEventListener('mousedown', pointerDown);
    el.addEventListener('touchstart', pointerDown, { passive: true });
  }

  function returnPieceToTray(piece, trayEl){
    const el = piece.el;
    const wrap = el.closest('.puzzle-board-wrap');
    const wrapRect = wrap.getBoundingClientRect();
    const currentLeft = parseFloat(el.style.left) || 0;
    const currentTop = parseFloat(el.style.top) || 0;

    // animate (in wrap coordinates) toward the tray's home slot, then reparent
    const trayRectNow = trayEl.getBoundingClientRect();
    const targetLeftInWrap = (trayRectNow.left - wrapRect.left) + piece.homeLeft;
    const targetTopInWrap = (trayRectNow.top - wrapRect.top) + piece.homeTop;

    gsap.to(el, {
      left: targetLeftInWrap,
      top: targetTopInWrap,
      duration: 0.35,
      ease: 'power2.inOut',
      onComplete(){
        trayEl.appendChild(el);
        el.style.position = 'absolute';
        el.style.left = piece.homeLeft + 'px';
        el.style.top = piece.homeTop + 'px';
        el.style.width = piece.trayW + 'px';
        el.style.height = piece.trayH + 'px';
        const scaleRatio = piece.trayW / piece.w;
        el.style.backgroundSize = `${piece.renderW * scaleRatio}px ${piece.renderH * scaleRatio}px`;
        el.style.backgroundPosition = `-${piece.col * piece.w * scaleRatio}px -${piece.row * piece.h * scaleRatio}px`;
      }
    });
  }

  function snapPieceIntoBoard(piece, board, targetW, targetH){
    piece.locked = true;
    piece.inTray = false;
    const el = piece.el;

    // move into board, resized to target dims, positioned exactly
    board.appendChild(el);
    el.style.position = 'absolute';
    el.style.width = targetW + 'px';
    el.style.height = targetH + 'px';
    el.style.left = piece.correctX + 'px';
    el.style.top = piece.correctY + 'px';
    el.style.backgroundSize = `${piece.renderW}px ${piece.renderH}px`;
    el.style.backgroundPosition = `-${piece.col * targetW}px -${piece.row * targetH}px`;
    el.classList.add('is-locked', 'snap-glow');
    el.style.cursor = 'default';
    setTimeout(() => el.classList.remove('snap-glow'), 500);

    BgFX.playSnapSound();
    const rect = el.getBoundingClientRect();
    BgFX.spawnConfetti(rect.left + rect.width/2, rect.top + rect.height/2, 10);

    lockedCount++;
    updatePuzzleProgress(Math.round((lockedCount/totalPieces) * 100));

    if(lockedCount === totalPieces){
      setTimeout(onPuzzleComplete, 250);
    }
  }

  function updatePuzzleProgress(pct){
    $('#puzzleProgressFill').style.width = pct + '%';
    $('#puzzleProgressText').textContent = `${pct}% complete`;
  }

  function onPuzzleComplete(){
    const banner = $('#puzzleCompleteBanner');
    banner.hidden = false;
    gsap.to(banner, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' });
    BgFX.playSuccessChime();
    const board = $('#puzzleBoard');
    const r = board.getBoundingClientRect();
    BgFX.spawnConfetti(r.left + r.width/2, r.top + 20, 30);
    BgFX.spawnSparkle(r.left + r.width/2, r.top + r.height/2, 16);

    gsap.to('.puzzle-piece.is-locked', {
      filter: 'brightness(1.05)',
      duration: 0.4,
      onComplete(){
        $all('.puzzle-piece').forEach(p => { p.style.boxShadow = 'none'; });
      }
    });

    setTimeout(() => {
      gsap.to('#puzzleBoard', {
        scale: 1.04, duration: 0.4, ease: 'power2.out', yoyo: true, repeat: 1,
      });
    }, 500);

    setTimeout(() => {
      if(onCompleteCb) onCompleteCb(stripCanvas);
    }, 1600);
  }

  function getStripCanvas(){ return stripCanvas; }

  return { setup, getStripCanvas };
})();
