/* ============================================================
   CAMERA — MediaDevices access, countdown, capture sequence
   ============================================================ */

const Camera = (() => {
  let stream = null;
  let videoEl, canvasEl;
  let isCapturing = false;

  function init(){
    videoEl = $('#cameraVideo');
    canvasEl = $('#captureCanvas');
  }

  async function requestPermission(){
    const errorEl = $('#permissionError');
    errorEl.hidden = true;
    try{
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: STATE.facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      videoEl.srcObject = stream;
      await videoEl.play().catch(() => {});
      return true;
    }catch(err){
      errorEl.textContent = 'Camera access was denied or unavailable. Please allow camera permission in your browser settings and try again.';
      errorEl.hidden = false;
      return false;
    }
  }

  async function switchCamera(){
    STATE.facingMode = STATE.facingMode === 'user' ? 'environment' : 'user';
    if(stream){
      stream.getTracks().forEach(t => t.stop());
    }
    videoEl.classList.toggle('mirrored');
    try{
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: STATE.facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      videoEl.srcObject = stream;
      videoEl.style.transform = STATE.facingMode === 'user' ? 'scaleX(-1)' : 'scaleX(1)';
    }catch(e){ showToast('Could not switch camera'); }
  }

  function stopStream(){
    if(stream){
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
  }

  function setPoseGuide(index){
    const pose = POSES[index % POSES.length];
    const emojiEl = $('#poseEmoji');
    const labelEl = $('#poseLabel');
    emojiEl.textContent = pose.emoji;
    labelEl.textContent = pose.label;
    gsap.fromTo('#poseGuide', { y: -10, opacity: 0.6 }, { y: 0, opacity: 1, duration: 0.35, ease: 'back.out(2)' });
  }

  function updateProgress(index){
    $('#frameProgressText').textContent = `${index}/${CONFIG.TOTAL_FRAMES}`;
  }

  function runCountdown(){
    return new Promise(resolve => {
      const overlay = $('#countdownOverlay');
      const numberEl = $('#countdownNumber');
      overlay.hidden = false;
      let n = CONFIG.COUNTDOWN_FROM;

      function step(){
        if(n === 0){
          numberEl.textContent = 'Smile 😊';
          gsap.fromTo(numberEl, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(3)' });
          setTimeout(() => { overlay.hidden = true; resolve(); }, 420);
          return;
        }
        numberEl.textContent = n;
        BgFX.playCountdownTick();
        gsap.fromTo(numberEl, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(3)' });
        n--;
        setTimeout(step, 700);
      }
      step();
    });
  }

  function flashShutter(){
    const flash = $('#shutterFlash');
    gsap.fromTo(flash, { opacity: 0 }, { opacity: 0.85, duration: 0.06, onComplete: () => {
      gsap.to(flash, { opacity: 0, duration: 0.25 });
    }});
    BgFX.playShutterSound();
  }

  function captureFrame(){
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    canvasEl.width = vw;
    canvasEl.height = vh;
    const ctx = canvasEl.getContext('2d');
    // mirror to match the preview the user sees
    if(STATE.facingMode === 'user'){
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, 0, 0, vw, vh);
    return canvasEl.toDataURL('image/jpeg', 0.92);
  }

  function addPreviewThumb(dataUrl){
    const strip = $('#previewStrip');
    const img = document.createElement('img');
    img.className = 'preview-thumb';
    img.src = dataUrl;
    strip.appendChild(img);
    gsap.fromTo(img, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.5)' });
  }

  async function runFullSession(onComplete){
    if(isCapturing) return;
    isCapturing = true;
    STATE.photos = [];
    $('#previewStrip').innerHTML = '';
    updateProgress(0);

    for(let i = 0; i < CONFIG.TOTAL_FRAMES; i++){
      setPoseGuide(i);
      await runCountdown();
      const dataUrl = captureFrame();
      STATE.photos.push(dataUrl);
      flashShutter();
      addPreviewThumb(dataUrl);
      updateProgress(i + 1);
      await new Promise(r => setTimeout(r, 550)); // brief pause before next pose
    }

    isCapturing = false;
    onComplete();
  }

  return { init, requestPermission, switchCamera, stopStream, runFullSession };
})();
