(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = $('magic');
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, particles = [], burst = [], lastFrame = 0;
  let busy = false, celebrated = false, soundOn = false, audioContext;
  const wait = ms => new Promise(resolve => setTimeout(resolve, reducedMotion ? 0 : ms));

  function resize() {
    width = window.innerWidth; height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio; canvas.height = height * ratio;
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    particles = Array.from({ length: Math.min(55, Math.floor(width / 20)) }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: Math.random() * 1.1 + .3, speed: Math.random() * .22 + .08,
      phase: Math.random() * Math.PI * 2
    }));
    if (reducedMotion) draw(0);
  }
  function draw(time) {
    if (!ctx) return;
    const delta = Math.min((time - lastFrame) / 16.67 || 1, 3); lastFrame = time;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      if (!reducedMotion) { p.y -= p.speed * delta; p.x += Math.sin(time / 3000 + p.phase) * .08 * delta; }
      if (p.y < -5) p.y = height + 5;
      const alpha = .2 + (Math.sin(time / 1700 + p.phase) + 1) * .22;
      ctx.fillStyle = `rgba(222,183,101,${alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    burst = burst.filter(p => p.life > 0);
    for (const p of burst) {
      p.x += p.vx * delta; p.y += p.vy * delta; p.vy += .012 * delta; p.vx *= .994;
      p.life -= .009 * delta;
      ctx.fillStyle = `rgba(255,218,139,${Math.max(0, p.life)})`;
      ctx.shadowColor = '#f9cd70'; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.max(.1, p.life), 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (!reducedMotion) requestAnimationFrame(draw);
  }
  function sparkle(element, amount = 80) {
    if (reducedMotion || !ctx) return;
    const rect = element.getBoundingClientRect();
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2, speed = Math.random() * 4 + .5;
      burst.push({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .6,
        r: Math.random() * 2 + .5, life: Math.random() * .5 + .55 });
    }
  }
  function chime(final = false) {
    if (!soundOn || !audioContext) return;
    const now = audioContext.currentTime;
    const notes = final ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [659.25, 987.77, 1318.51];
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      const start = now + index * .12;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.035, start + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, start + 1.7);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(start); oscillator.stop(start + 1.8);
    });
  }
  async function changeScene(from, to, focus) {
    from.classList.add('leaving');
    await wait(650);
    from.hidden = true; from.classList.remove('active', 'leaving');
    to.hidden = false; to.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
    $(focus).focus({ preventScroll: true });
  }
  $('open-letter').addEventListener('click', async () => {
    if (busy) return; busy = true;
    $('open-letter').disabled = true;
    sparkle($('open-letter')); chime();
    $('envelope').classList.add('opening');
    $('seal-hint').style.opacity = '0';
    await wait(1500);
    await changeScene($('arrival'), $('invitation'), 'letter-title');
    busy = false;
  });
  $('reveal-ticket').addEventListener('click', async () => {
    if (busy) return; busy = true;
    $('reveal-ticket').disabled = true; chime();
    await changeScene($('invitation'), $('journey'), 'ticket-title');
    sparkle($('ticket'), 115); busy = false;
  });
  $('ticket').addEventListener('click', () => {
    if (busy || celebrated) return;
    celebrated = true; chime(true); sparkle($('ticket'), 190);
    document.body.classList.add('celebrated');
    $('final-message').hidden = false; $('replay').hidden = false;
    $('ticket').setAttribute('aria-label', 'Hogwarts Express. Tara and Arash. A ticket to our next movie night.');
    $('final-quote').focus({ preventScroll: true });
  });
  $('replay').addEventListener('click', async () => {
    if (busy) return; busy = true;
    await changeScene($('journey'), $('arrival'), 'arrival-title');
    document.body.classList.remove('celebrated');
    celebrated = false; burst = [];
    $('envelope').classList.remove('opening');
    $('open-letter').disabled = false; $('reveal-ticket').disabled = false;
    $('seal-hint').style.opacity = '';
    $('final-message').hidden = true; $('replay').hidden = true;
    $('ticket').setAttribute('aria-label', 'Your Hogwarts Express ticket. Click to discover one last bit of magic.');
    $('open-letter').focus({ preventScroll: true }); busy = false;
  });
  document.querySelector('.sound-toggle').addEventListener('click', async event => {
    const button = event.currentTarget;
    if (!audioContext) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { button.disabled = true; button.title = 'Sound is unavailable in this browser'; return; }
      audioContext = new Audio();
    }
    try { await audioContext.resume(); } catch { return; }
    soundOn = !soundOn;
    button.setAttribute('aria-pressed', String(soundOn));
    button.setAttribute('aria-label', `Turn magical sound ${soundOn ? 'off' : 'on'}`);
    button.title = `Turn magical sound ${soundOn ? 'off' : 'on'}`;
    if (soundOn) chime();
  });
  window.addEventListener('resize', resize, { passive: true });
  resize(); if (!reducedMotion) requestAnimationFrame(draw);
})();
