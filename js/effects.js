/* Canvas particle effects and background music. No libraries. */
(function () {
  "use strict";

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLORS = ["#ff6fae", "#c9a0ff", "#8fcdf7", "#ffb997", "#ffd45c", "#ffffff"];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[(Math.random() * list.length) | 0];

  const ambient = document.getElementById("ambient");
  const fx = document.getElementById("fx");
  const actx = ambient.getContext("2d");
  const fctx = fx.getContext("2d");
  let W = 0, H = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    for (const c of [ambient, fx]) {
      c.width = W * dpr;
      c.height = H * dpr;
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (calm) fill();
  }

  /* ---- shapes, pre-rendered once as sprites ---- */
  const sprites = {};
  function sprite(key, draw) {
    if (!sprites[key]) {
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const g = c.getContext("2d");
      g.translate(48, 48);
      draw(g);
      sprites[key] = c;
    }
    return sprites[key];
  }
  function heartPath(g, s) {
    g.beginPath();
    g.moveTo(0, s * .8);
    g.bezierCurveTo(-s * 1.4, -s * .1, -s * .7, -s, 0, -s * .35);
    g.bezierCurveTo(s * .7, -s, s * 1.4, -s * .1, 0, s * .8);
    g.closePath();
  }
  const heart = (color) => sprite("h" + color, (g) => {
    g.shadowColor = color; g.shadowBlur = 12; g.fillStyle = color;
    heartPath(g, 30); g.fill();
  });
  const star = (color) => sprite("s" + color, (g) => {
    g.shadowColor = color; g.shadowBlur = 14; g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 9 : 36, a = i * Math.PI / 4;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.fill();
  });
  const balloon = (color) => sprite("b" + color, (g) => {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(0, -10, 24, 30, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(0, 18); g.lineTo(-5, 26); g.lineTo(5, 26); g.fill();
    g.strokeStyle = "rgba(120,60,110,.4)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-9, 35, 0, 47); g.stroke();
    g.fillStyle = "rgba(255,255,255,.6)";
    g.beginPath(); g.ellipse(-9, -21, 6, 10, .6, 0, 7); g.fill();
  });
  const wing = (color) => sprite("w" + color, (g) => {
    g.fillStyle = color;
    for (const side of [-1, 1]) {
      g.beginPath(); g.ellipse(side * 19, -10, 20, 15, side * -.5, 0, 7); g.fill();
      g.beginPath(); g.ellipse(side * 13, 14, 13, 11, side * .5, 0, 7); g.fill();
    }
    g.fillStyle = "#6d2c6a";
    g.beginPath(); g.ellipse(0, 1, 3, 20, 0, 0, 7); g.fill();
  });
  const petal = (color) => sprite("p" + color, (g) => {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, -32);
    g.quadraticCurveTo(30, -8, 0, 32);
    g.quadraticCurveTo(-30, -8, 0, -32);
    g.fill();
  });
  const emoji = (ch) => sprite("e" + ch, (g) => {
    g.font = "60px serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(ch, 0, 4);
  });
  const ring = () => sprite("ring", (g) => {
    g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3;
    g.fillStyle = "rgba(255,180,220,.25)";
    g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); g.stroke();
  });

  /* ---- ambient layer ---- */
  const MOODS = {
    intro: ["star", "star", "heart"],
    party: ["balloon", "balloon", "heart", "star", "confetti", "confetti", "butterfly"],
    hearts: ["heart", "heart", "heart", "star", "butterfly"],
    petals: ["petal", "petal", "petal", "heart", "butterfly"],
    fun: ["heart", "confetti", "confetti", "laugh"],
    stars: ["star", "star", "star", "heart"],
    bubbles: ["ring", "ring", "heart", "butterfly"],
    sparkle: ["star", "heart", "confetti"],
    finale: ["balloon", "balloon", "star", "star", "rose", "heart", "heart", "butterfly"]
  };
  let mood = "intro";
  let items = [];

  function makeItem(anywhere) {
    const type = pick(MOODS[mood] || MOODS.hearts);
    const up = type === "heart" || type === "ring";
    const p = {
      type, up,
      x: rand(0, W),
      y: anywhere ? rand(0, H) : up ? H + 60 : -60,
      size: rand(14, 34), vy: rand(20, 55), sway: rand(10, 40), phase: rand(0, 7),
      rot: rand(-.4, .4), spin: 0, color: pick(COLORS.slice(0, 5)), alpha: rand(.55, .95)
    };
    if (type === "balloon") { p.size = rand(46, 76); }
    if (type === "butterfly") { p.size = rand(26, 42); p.vy = rand(10, 28); p.sway = rand(50, 110); }
    if (type === "star") { p.size = rand(9, 24); p.vy = rand(5, 20); p.color = pick(["#ffd45c", "#fff3b0", "#ffffff"]); }
    if (type === "confetti") { p.size = rand(6, 11); p.spin = rand(-4, 4); p.vy = rand(40, 90); }
    if (type === "petal") { p.spin = rand(-1.5, 1.5); p.color = pick(["#ff9fc6", "#ffc2d9", "#e3c6ff"]); }
    return p;
  }

  function fill() {
    const count = Math.round(Math.min(Math.max(W / 22, 22), 55));
    items = Array.from({ length: count }, () => makeItem(true));
    if (calm) drawAmbient(0, 0);
  }

  function setMood(next) {
    if (next === mood) return;
    mood = next;
    // change over gradually: a few appear right away, the rest recycle naturally
    for (let i = 0; i < items.length; i += 2) items[i] = makeItem(true);
    if (calm) fill();
  }

  function drawAmbient(dt, t) {
    actx.clearRect(0, 0, W, H);
    for (let i = 0; i < items.length; i++) {
      let p = items[i];
      p.y += (p.up ? -p.vy : p.vy) * dt;
      p.rot += p.spin * dt;
      if (p.y > H + 70 || p.y < -70) p = items[i] = makeItem(false);
      const x = p.x + Math.sin(t * .8 + p.phase) * p.sway;
      actx.save();
      actx.translate(x, p.y);
      actx.rotate(p.rot);
      actx.globalAlpha = p.type === "star" ? p.alpha * (.55 + .45 * Math.sin(t * 3 + p.phase)) : p.alpha;
      const s = p.size * 1.4;
      if (p.type === "confetti") {
        actx.fillStyle = p.color;
        actx.scale(Math.cos(t * 4 + p.phase), 1);
        actx.fillRect(-p.size / 2, -p.size, p.size, p.size * 2);
      } else {
        let img;
        if (p.type === "heart") img = heart(p.color);
        else if (p.type === "star") img = star(p.color);
        else if (p.type === "balloon") img = balloon(p.color);
        else if (p.type === "petal") img = petal(p.color);
        else if (p.type === "ring") img = ring();
        else if (p.type === "rose") img = emoji("🌹");
        else if (p.type === "laugh") img = emoji(p.phase > 3.5 ? "😂" : "🙈");
        else { img = wing(p.color); actx.scale(.3 + .7 * Math.abs(Math.sin(t * 7 + p.phase)), 1); }
        actx.drawImage(img, -s / 2, -s / 2, s, s);
      }
      actx.restore();
    }
  }

  /* ---- foreground bursts and fireworks ---- */
  let bits = [];
  let fireworks = false, nextRocket = 0;

  function burst(x, y, count = 120, power = 420) {
    if (calm) count = 0;
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2), v = rand(.15, 1) * power;
      bits.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .25,
        g: 320, drag: 1.6, life: rand(1.3, 2.8), age: 0,
        kind: pick(["heart", "confetti", "confetti", "star"]),
        size: rand(7, 18), color: pick(COLORS), rot: rand(0, 6), spin: rand(-8, 8)
      });
    }
  }

  function explode(x, y) {
    const color = pick(COLORS.slice(0, 5)), heartShape = Math.random() < .35;
    for (let i = 0; i < 56; i++) {
      const a = i / 56 * Math.PI * 2;
      let vx = Math.cos(a) * 190, vy = Math.sin(a) * 190;
      if (heartShape) {
        vx = 16 * Math.pow(Math.sin(a), 3) * 11;
        vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 11;
      }
      bits.push({ x, y, vx, vy, g: 70, drag: 1.4, life: rand(1.2, 1.9), age: 0, kind: "spark", size: rand(2, 4), color, rot: 0, spin: 0 });
    }
  }

  function drawFx(dt) {
    fctx.clearRect(0, 0, W, H);
    if (fireworks && !calm && (nextRocket -= dt) <= 0) {
      nextRocket = rand(.5, 1.3);
      explode(rand(W * .1, W * .9), rand(H * .1, H * .55));
    }
    bits = bits.filter((b) => (b.age += dt) < b.life && b.y < H + 40);
    for (const b of bits) {
      const k = Math.exp(-b.drag * dt);
      b.vx *= k; b.vy = b.vy * k + b.g * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt;
      fctx.save();
      fctx.globalAlpha = Math.min(1, (b.life - b.age) * 1.6);
      fctx.translate(b.x, b.y);
      fctx.rotate(b.rot);
      if (b.kind === "spark") {
        fctx.fillStyle = b.color;
        fctx.beginPath(); fctx.arc(0, 0, b.size, 0, 7); fctx.fill();
      } else if (b.kind === "confetti") {
        fctx.fillStyle = b.color;
        fctx.fillRect(-b.size / 3, -b.size / 2, b.size * .66, b.size);
      } else {
        const img = b.kind === "heart" ? heart(b.color) : star(b.color);
        fctx.drawImage(img, -b.size, -b.size, b.size * 2, b.size * 2);
      }
      fctx.restore();
    }
  }

  let last = 0;
  function loop(now) {
    const dt = Math.min((now - last) / 1000 || 0, .05);
    last = now;
    if (!calm) drawAmbient(dt, now / 1000);
    drawFx(dt);
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  fill();
  requestAnimationFrame(loop);

  window.FX = { calm, burst, setMood, fireworks: (on) => { fireworks = on; } };

  /* ---- music: a song file if configured, else a soft music-box melody ---- */
  let audio = null, ctx = null, master = null, timer = 0;
  let playing = false, muted = false, step = 0, nextTime = 0;
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  // C - G - Am - F, eight notes per chord
  const CHORDS = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]];
  const MELODY = [76, 0, 79, 0, 84, 0, 79, 0, 74, 0, 79, 0, 83, 0, 79, 0,
                  72, 0, 76, 0, 81, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 74];

  function tone(freq, when, length, volume, type) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, when + length);
    osc.connect(gain).connect(master);
    osc.start(when);
    osc.stop(when + length);
  }

  function schedule() {
    while (nextTime < ctx.currentTime + .4) {
      const chord = CHORDS[Math.floor(step / 8) % 4];
      const beat = step % 8;
      tone(hz(chord[[0, 1, 2, 1][beat % 4]]), nextTime, 1.1, .09, "sine");
      if (beat === 0) tone(hz(chord[0] - 12), nextTime, 2.6, .12, "triangle");
      const note = MELODY[step % MELODY.length];
      if (note) {
        tone(hz(note), nextTime, 1.4, .12, "sine");
        tone(hz(note + 12), nextTime, .6, .025, "sine");
      }
      step++;
      nextTime += .34;
    }
  }

  function startSynth() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    master.gain.value = muted ? 0 : 1;
    ctx.resume();
    nextTime = ctx.currentTime + .1;
    clearInterval(timer);
    timer = setInterval(schedule, 100);
  }

  /* YouTube birthday song: once it starts, the music buttons control it */
  let yt = null, ytReady = false, onSong = false, wanted = false;
  const notify = () => window.Music.onchange && window.Music.onchange(playing);

  function stopBackground() {
    if (audio) audio.pause();
    clearInterval(timer);
    if (ctx) ctx.suspend();
  }

  if (window.SITE.youtube) {
    window.onYouTubeIframeAPIReady = () => {
      const start = window.SITE.youtubeStart || 0;
      yt = new YT.Player("ytPlayer", {
        videoId: window.SITE.youtube,
        playerVars: { start, playsinline: 1, rel: 0 },
        events: {
          onReady() {
            ytReady = true;
            if (muted) yt.mute();
            if (wanted) yt.playVideo();
          },
          onStateChange(e) {
            if (e.data === YT.PlayerState.PLAYING) {
              onSong = playing = true;
              stopBackground();
              notify();
            } else if (onSong && e.data === YT.PlayerState.PAUSED) {
              playing = false;
              notify();
            } else if (e.data === YT.PlayerState.ENDED) {
              yt.seekTo(start);
              yt.playVideo();
            }
          }
        }
      });
    };
    const api = document.createElement("script");
    api.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(api);
  } else {
    document.getElementById("songCard").remove();
  }

  function play() {
    playing = true;
    if (onSong) { yt.playVideo(); return; }
    const song = window.SITE.song;
    if (song && !audio) {
      audio = new Audio(song);
      audio.loop = true;
      audio.volume = .6;
      audio.muted = muted;
      audio.addEventListener("error", () => { window.SITE.song = ""; audio = null; if (playing) startSynth(); });
    }
    if (audio) audio.play().catch(() => {});
    else startSynth();
  }
  function pause() {
    playing = false;
    if (onSong) yt.pauseVideo();
    stopBackground();
  }

  /* Browsers hold sound back until the first tap or key press */
  const blocked = () => playing && !onSong && (audio ? audio.paused : !!ctx && ctx.state !== "running");
  function unlock() {
    if (!blocked()) return;
    if (audio) audio.play().catch(() => {});
    else ctx.resume();
  }
  for (const type of ["click", "touchend", "keydown"]) {
    document.addEventListener(type, (e) => { if (!e.target.closest("#music")) unlock(); }, true);
  }

  let resumeOnReturn = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { resumeOnReturn = playing; if (playing) pause(); }
    else if (resumeOnReturn) play();
  });

  window.Music = {
    start() { if (!playing) play(); },
    song() { wanted = true; if (ytReady) yt.playVideo(); },
    toggle() {
      if (blocked()) unlock();
      else playing ? pause() : play();
      return playing;
    },
    toggleMute() {
      muted = !muted;
      if (audio) audio.muted = muted;
      if (master) master.gain.value = muted ? 0 : 1;
      if (ytReady) muted ? yt.mute() : yt.unMute();
      return muted;
    }
  };
})();
