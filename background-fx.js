/* ============================================================
   BACKGROUND-FX — ambient floaters, canvas particle effects,
   and lightweight WebAudio sound design (no external assets)
   ============================================================ */

const BgFX = (() => {

  /* ---------- Ambient floating emoji in the backdrop ---------- */
  const FLOAT_EMOJIS = ['☁️','💗','🌸','🎀','⭐','🍓','😊','✨','🧸'];

  function initFloaters(){
    const container = $('#floaters');
    const count = window.innerWidth < 600 ? 10 : 16;
    for(let i = 0; i < count; i++){
      const el = document.createElement('span');
      el.className = 'floater';
      el.textContent = FLOAT_EMOJIS[Math.floor(Math.random() * FLOAT_EMOJIS.length)];
      const startX = rand(0, 100);
      const size = rand(0.9, 1.8);
      el.style.left = startX + 'vw';
      el.style.top = rand(0, 100) + 'vh';
      el.style.fontSize = size + 'rem';
      container.appendChild(el);

      gsap.to(el, {
        y: () => rand(-40, 40),
        x: () => rand(-30, 30),
        rotation: () => rand(-20, 20),
        duration: () => rand(4, 8),
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: rand(0, 3),
      });
    }
  }

  /* ---------- Canvas particle engine (confetti / sparkle / hearts) ---------- */
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let rafId = null;

  function resizeCanvas(){
    canvas.width = window.innerWidth * devicePixelRatio;
    canvas.height = window.innerHeight * devicePixelRatio;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const CONFETTI_COLORS = ['#FF8FB8','#FFC97A','#C9B6F2','#B7DCFA','#FF5C96'];

  function spawnConfetti(x, y, count = 14){
    for(let i = 0; i < count; i++){
      particles.push({
        type: 'confetti',
        x, y,
        vx: rand(-3, 3),
        vy: rand(-6, -2),
        gravity: 0.18,
        size: rand(4, 8),
        color: CONFETTI_COLORS[Math.floor(Math.random()*CONFETTI_COLORS.length)],
        rotation: rand(0, 360),
        vr: rand(-10, 10),
        life: 0,
        maxLife: rand(50, 80),
      });
    }
    ensureLoop();
  }

  function spawnSparkle(x, y, count = 8){
    for(let i = 0; i < count; i++){
      const angle = rand(0, Math.PI * 2);
      const speed = rand(1, 3);
      particles.push({
        type: 'sparkle',
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.02,
        size: rand(3, 6),
        life: 0,
        maxLife: rand(30, 45),
      });
    }
    ensureLoop();
  }

  function spawnHearts(x, y, count = 6){
    for(let i = 0; i < count; i++){
      particles.push({
        type: 'heart',
        x: x + rand(-20, 20), y,
        vx: rand(-0.6, 0.6),
        vy: rand(-1.8, -0.9),
        gravity: -0.01,
        size: rand(14, 22),
        life: 0,
        maxLife: rand(60, 90),
        sway: rand(0, Math.PI * 2),
      });
    }
    ensureLoop();
  }

  function spawnBubbles(x, y, count = 5){
    for(let i = 0; i < count; i++){
      particles.push({
        type: 'bubble',
        x: x + rand(-30,30), y,
        vx: rand(-0.4, 0.4),
        vy: rand(-1.2, -0.5),
        gravity: -0.005,
        size: rand(6, 16),
        life: 0,
        maxLife: rand(70, 110),
      });
    }
    ensureLoop();
  }

  function drawHeartShape(x, y, size){
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    ctx.bezierCurveTo(x, y, x - size/2, y, x - size/2, y + topCurveHeight);
    ctx.bezierCurveTo(x - size/2, y + (size + topCurveHeight)/2, x, y + (size + topCurveHeight)/2, x, y + size);
    ctx.bezierCurveTo(x, y + (size + topCurveHeight)/2, x + size/2, y + (size + topCurveHeight)/2, x + size/2, y + topCurveHeight);
    ctx.bezierCurveTo(x + size/2, y, x, y, x, y + topCurveHeight);
    ctx.closePath();
  }

  function tick(){
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter(p => p.life < p.maxLife);

    for(const p of particles){
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      const lifeRatio = p.life / p.maxLife;
      const alpha = 1 - lifeRatio;

      ctx.globalAlpha = clamp(alpha, 0, 1);

      if(p.type === 'confetti'){
        p.rotation += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation * Math.PI / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size/2, -p.size/4, p.size, p.size/2);
        ctx.restore();
      } else if(p.type === 'sparkle'){
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = '#FFD9E8';
        ctx.shadowColor = '#FFB7D5';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        const s = p.size;
        ctx.moveTo(0, -s); ctx.lineTo(s*0.3, -s*0.3); ctx.lineTo(s, 0);
        ctx.lineTo(s*0.3, s*0.3); ctx.lineTo(0, s); ctx.lineTo(-s*0.3, s*0.3);
        ctx.lineTo(-s, 0); ctx.lineTo(-s*0.3, -s*0.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if(p.type === 'heart'){
        p.x += Math.sin(p.life * 0.1 + p.sway) * 0.3;
        ctx.fillStyle = '#FF8FB8';
        drawHeartShape(p.x, p.y, p.size);
        ctx.fill();
      } else if(p.type === 'bubble'){
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if(particles.length > 0){
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function ensureLoop(){
    if(!rafId) rafId = requestAnimationFrame(tick);
  }

  // ambient gentle bubbles/sparkles ticking occasionally
  function startAmbient(){
    setInterval(() => {
      if(document.hidden) return;
      const x = rand(0, window.innerWidth);
      spawnSparkle(x, window.innerHeight * rand(0.1, 0.9), 1);
    }, 1400);
  }

  /* ---------- WebAudio sound design (no external files) ---------- */
  let audioCtx = null;
  function getAudioCtx(){
    if(!audioCtx){
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.15, delay = 0){
    try{
      const ctxA = getAudioCtx();
      const osc = ctxA.createOscillator();
      const gain = ctxA.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = volume;
      osc.connect(gain);
      gain.connect(ctxA.destination);
      const startTime = ctxA.currentTime + delay;
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }catch(e){ /* audio unavailable, fail silently */ }
  }

  function playShutterSound(){
    playTone(1800, 0.04, 'square', 0.12);
    playTone(600, 0.06, 'square', 0.08, 0.04);
  }

  function playClickSound(){
    playTone(900, 0.05, 'sine', 0.1);
  }

  function playSnapSound(){
    playTone(1200, 0.08, 'triangle', 0.12);
    playTone(1600, 0.1, 'sine', 0.08, 0.05);
  }

  function playSuccessChime(){
    [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.25, 'sine', 0.12, i * 0.09));
  }

  function playCountdownTick(){
    playTone(700, 0.08, 'sine', 0.1);
  }

  /* ---------- Background music (simple generative lofi-ish loop) ---------- */
  let musicNodes = null;
  let musicInterval = null;

  function startMusic(){
    if(musicNodes) return;
    try{
      const ctxA = getAudioCtx();
      const masterGain = ctxA.createGain();
      masterGain.gain.value = 0.05;
      masterGain.connect(ctxA.destination);
      musicNodes = { masterGain };

      const notes = [261.6, 329.6, 392.0, 349.2, 293.6, 392.0, 261.6, 329.6]; // soft piano-ish loop
      let idx = 0;
      musicInterval = setInterval(() => {
        if(STATE.musicMuted) return;
        const freq = notes[idx % notes.length];
        const osc = ctxA.createOscillator();
        const g = ctxA.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.value = 0;
        osc.connect(g);
        g.connect(masterGain);
        const t = ctxA.currentTime;
        g.gain.linearRampToValueAtTime(0.6, t + 0.4);
        g.gain.linearRampToValueAtTime(0, t + 1.6);
        osc.start(t);
        osc.stop(t + 1.7);
        idx++;
      }, 900);
    }catch(e){ /* ignore */ }
  }

  function setMuted(muted){
    STATE.musicMuted = muted;
  }

  return {
    initFloaters, spawnConfetti, spawnSparkle, spawnHearts, spawnBubbles,
    startAmbient, playShutterSound, playClickSound, playSnapSound,
    playSuccessChime, playCountdownTick, startMusic, setMuted, getAudioCtx,
  };
})();
