/* ============================================================
   APP — scene router, transitions, top-level event wiring
   ============================================================ */

const App = (() => {

  function goToScene(name, opts = {}){
    const current = $('.scene.is-active');
    const next = $(`.scene[data-scene="${name}"]`);
    if(!next || current === next) return;

    if(opts.curtain){
      playCurtainTransition(() => {
        if(current) current.classList.remove('is-active');
        next.classList.add('is-active');
        animateSceneIn(next);
      });
    } else {
      if(current) current.classList.remove('is-active');
      next.classList.add('is-active');
      animateSceneIn(next);
    }
  }

  function animateSceneIn(sceneEl){
    const card = sceneEl.querySelector('.glass-card, .scene-card');
    if(card){
      gsap.fromTo(card, { opacity: 0, y: 18, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out' });
    }
  }

  function playCurtainTransition(onMid){
    const curtain = $('#curtain');
    const left = $('.curtain-left');
    const right = $('.curtain-right');
    gsap.set(left, { xPercent: -100 });
    gsap.set(right, { xPercent: 100 });
    curtain.style.pointerEvents = 'auto';

    gsap.timeline()
      .to([left, right], { xPercent: 0, duration: 0.45, ease: 'power3.inOut' })
      .add(() => { onMid(); })
      .to([left, right], { xPercent: (i) => i === 0 ? -100 : 100, duration: 0.45, ease: 'power3.inOut', delay: 0.05 })
      .add(() => { curtain.style.pointerEvents = 'none'; });
  }

  /* ---------------- LANDING ---------------- */
  function bindLanding(){
    $('#startSessionBtn').addEventListener('click', () => {
      BgFX.playClickSound();
      goToScene('difficulty', { curtain: true });
    });
  }

  /* ---------------- DIFFICULTY ---------------- */
  function bindDifficulty(){
    $all('.diff-card').forEach(card => {
      card.addEventListener('click', () => {
        $all('.diff-card').forEach(c => c.classList.toggle('is-selected', c === card));
        STATE.difficulty = card.dataset.difficulty;
        STATE.pieceCount = parseInt(card.dataset.pieces, 10);
        $('#diffContinueBtn').disabled = false;
        BgFX.playClickSound();
      });
    });
    $('#diffContinueBtn').addEventListener('click', () => {
      goToScene('permission', { curtain: true });
    });
  }

  /* ---------------- PERMISSION ---------------- */
  function bindPermission(){
    $('#grantCameraBtn').addEventListener('click', async () => {
      const ok = await Camera.requestPermission();
      if(ok){
        BgFX.startMusic();
        goToScene('camera', { curtain: true });
        startCaptureSession();
      }
    });
  }

  function startCaptureSession(){
    Camera.runFullSession(() => {
      buildTimeline();
      goToScene('timeline', { curtain: true });
    });
  }

  /* ---------------- TIMELINE ---------------- */
  function buildTimeline(){
    const strip = $('#timelineStrip');
    strip.innerHTML = '';
    STATE.photos.forEach((src, i) => {
      const img = document.createElement('img');
      img.className = 'timeline-thumb';
      img.src = src;
      strip.appendChild(img);
      gsap.fromTo(img, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, delay: i * 0.08, ease: 'power2.out' });
    });
  }

  function bindTimeline(){
    $('#toPuzzleBtn').addEventListener('click', () => {
      goToScene('puzzle', { curtain: true });
      setTimeout(() => {
        Puzzle.setup($('#puzzleBoard'), $('#puzzleTray'), STATE.pieceCount, onPuzzleSolved);
      }, 500);
    });
  }

  /* ---------------- PUZZLE ---------------- */
  function onPuzzleSolved(stripCanvas){
    STATE.puzzleSolved = true;
    renderApprovalCanvas(stripCanvas);
    goToScene('approval', { curtain: true });
  }

  function renderApprovalCanvas(stripCanvas){
    const target = $('#approvalCanvas');
    target.width = stripCanvas.width;
    target.height = stripCanvas.height;
    const tctx = target.getContext('2d');
    tctx.drawImage(stripCanvas, 0, 0);
    gsap.fromTo(target, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' });
  }

  /* ---------------- APPROVAL ---------------- */
  function bindApproval(){
    $('#approveBtn').addEventListener('click', () => {
      BgFX.playClickSound();
      goToScene('editor', { curtain: true });
      setTimeout(() => Editor.render(), 350);
    });
    $('#retakeBtn').addEventListener('click', () => {
      STATE.photos = [];
      STATE.puzzleSolved = false;
      goToScene('camera', { curtain: true });
      setTimeout(startCaptureSession, 500);
    });
  }

  /* ---------------- EDITOR ---------------- */
  function bindEditor(){
    $('#editorDoneBtn').addEventListener('click', () => {
      goToScene('memory', { curtain: true });
      spawnMemoryHearts();
      setTimeout(() => {
        finalizeResult();
        goToScene('result', { curtain: true });
      }, 3200);
    });
  }

  /* ---------------- MEMORY ---------------- */
  function spawnMemoryHearts(){
    const container = $('#memoryHearts');
    container.innerHTML = '';
    for(let i = 0; i < 14; i++){
      const span = document.createElement('span');
      span.textContent = '❤️';
      span.style.position = 'absolute';
      span.style.left = rand(5, 95) + '%';
      span.style.bottom = '-10%';
      span.style.fontSize = rand(1, 2.2) + 'rem';
      span.style.opacity = rand(0.4, 0.9);
      container.appendChild(span);
      gsap.to(span, {
        y: -window.innerHeight * rand(0.9, 1.3),
        x: rand(-40, 40),
        rotation: rand(-30, 30),
        duration: rand(3, 5),
        delay: rand(0, 1.5),
        ease: 'power1.out',
        opacity: 0,
      });
    }
    gsap.fromTo('#memoryLine', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', delay: 0.3 });
    BgFX.playSuccessChime();
  }

  /* ---------------- RESULT ---------------- */
  function finalizeResult(){
    const editorCanvas = Editor.getCanvas();
    const target = $('#resultCanvas');
    target.width = editorCanvas.width;
    target.height = editorCanvas.height;
    target.getContext('2d').drawImage(editorCanvas, 0, 0);
    drawQRPlaceholder();
  }

  function drawQRPlaceholder(){
    // Lightweight self-contained "QR-style" placeholder pattern (no backend / no external API),
    // deterministic pseudo-random module grid styled to look like a scannable code.
    const c = $('#qrCanvas');
    const ctx = c.getContext('2d');
    const size = 160;
    const modules = 18;
    const cell = size / modules;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,size,size);
    ctx.fillStyle = '#5B4B5A';

    let seed = 42;
    function nextRand(){ seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

    for(let y = 0; y < modules; y++){
      for(let x = 0; x < modules; x++){
        const isCorner = (x < 4 && y < 4) || (x > modules-5 && y < 4) || (x < 4 && y > modules-5);
        if(isCorner){
          const lx = x < 4 ? x : x - (modules-4);
          const ly = y < 4 ? y : y - (modules-4);
          if(lx === 0 || lx === 3 || ly === 0 || ly === 3 || (lx>=1&&lx<=2&&ly>=1&&ly<=2)){
            ctx.fillRect(x*cell, y*cell, cell, cell);
          }
          continue;
        }
        if(nextRand() > 0.55) ctx.fillRect(x*cell, y*cell, cell, cell);
      }
    }
  }

  function bindResult(){
    $('#downloadPngBtn').addEventListener('click', () => downloadCanvas('image/png', 'png'));
    $('#downloadJpgBtn').addEventListener('click', () => downloadCanvas('image/jpeg', 'jpg'));
    $('#shareBtn').addEventListener('click', shareResult);
    $('#copyLinkBtn').addEventListener('click', copyLink);
    $('#restartBtn').addEventListener('click', restartApp);
  }

  function downloadCanvas(mime, ext){
    const canvas = $('#resultCanvas');
    const link = document.createElement('a');
    link.download = `our-cute-photobooth.${ext}`;
    link.href = canvas.toDataURL(mime, 0.95);
    link.click();
    BgFX.spawnConfetti(window.innerWidth/2, window.innerHeight*0.3, 18);
    showToast(`Downloaded as ${ext.toUpperCase()} 🎉`);
  }

  async function shareResult(){
    const canvas = $('#resultCanvas');
    canvas.toBlob(async (blob) => {
      const file = new File([blob], 'our-cute-photobooth.png', { type: 'image/png' });
      if(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })){
        try{
          await navigator.share({ files: [file], title: 'Our Cute Photobooth', text: 'Look at our photostrip! ❤️' });
        }catch(e){ /* user cancelled */ }
      } else {
        showToast("Sharing isn't supported on this browser — try downloading instead 💕");
      }
    }, 'image/png');
  }

  function copyLink(){
    const url = window.location.href;
    navigator.clipboard?.writeText(url).then(() => {
      showToast('Link copied! 🔗');
    }).catch(() => {
      showToast('Could not copy link');
    });
  }

  function restartApp(){
    STATE.photos = [];
    STATE.placedStickers = [];
    STATE.puzzleSolved = false;
    Editor.reset();
    Camera.stopStream();
    goToScene('landing', { curtain: true });
  }

  /* ---------------- MUSIC TOGGLE ---------------- */
  function bindMusicToggle(){
    const btn = $('#musicToggle');
    btn.dataset.muted = 'true';
    btn.addEventListener('click', () => {
      const wasMuted = btn.dataset.muted === 'true';
      btn.dataset.muted = (!wasMuted).toString();
      BgFX.setMuted(!wasMuted);
      if(wasMuted){
        BgFX.getAudioCtx().resume?.();
      }
    });
  }

  /* ---------------- CAMERA BUTTONS ---------------- */
  function bindCameraControls(){
    $('#switchCamBtn').addEventListener('click', () => Camera.switchCamera());
  }

  function init(){
    Camera.init();
    BgFX.initFloaters();
    BgFX.startAmbient();
    Editor.init();

    bindLanding();
    bindDifficulty();
    bindPermission();
    bindTimeline();
    bindApproval();
    bindEditor();
    bindResult();
    bindMusicToggle();
    bindCameraControls();
  }

  return { init, goToScene };
})();

document.addEventListener('DOMContentLoaded', App.init);
