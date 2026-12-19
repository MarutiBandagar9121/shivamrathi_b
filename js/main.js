/* Scene flow and interactions. */
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const wait = (ms) => new Promise((done) => setTimeout(done, FX.calm ? 0 : ms));
  const center = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const behavior = FX.calm ? "auto" : "smooth";

  /* ================= SCENE 1: arrow ================= */
  const intro = $("#intro");
  const bowBtn = $("#bowBtn");
  let shot = false;

  bowBtn.addEventListener("click", async () => {
    if (shot) return;
    shot = true;
    Music.start();
    $("#music").hidden = false;

    bowBtn.classList.add("pulled");
    $("#bowString").setAttribute("d", "M18 96 L120 130 L222 96");
    await wait(550);

    const from = $("#bowArrow").getBoundingClientRect();
    const [, targetY] = center($("#balloon .balloon"));
    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.setAttribute("viewBox", "106 0 28 120");
    arrow.setAttribute("class", "flying-arrow");
    arrow.innerHTML = $("#bowArrow").innerHTML;
    Object.assign(arrow.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
    document.body.appendChild(arrow);
    $("#bowArrow").style.visibility = "hidden";
    $("#bowString").setAttribute("d", "M18 96 L120 96 L222 96");

    const travel = targetY - from.top;
    if (!FX.calm) {
      const trail = setInterval(() => {
        const [x, y] = center(arrow);
        FX.burst(x, y + 30, 3, 60);
      }, 45);
      await arrow.animate(
        [{ transform: "translateY(0)" }, { transform: `translateY(${travel}px)` }],
        { duration: 650, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }
      ).finished;
      clearInterval(trail);
    }

    const [x, y] = center($("#balloon .balloon"));
    arrow.remove();
    intro.classList.add("popped");
    FX.burst(x, y, 260, 650);
    setTimeout(() => FX.burst(x, y, 100, 380), 250);
    await wait(900);
    $("#introReveal").hidden = false;
    $("#seeBtn").focus({ preventScroll: true });
  });

  /* ================= step-by-step flow ================= */
  const scenes = $$(".scene");
  let unlocked = 0;

  function updateProgress() {
    const pct = Math.round((unlocked + 1) / scenes.length * 100);
    $("#progressFill").style.width = pct + "%";
    $(".progress-track").setAttribute("aria-valuenow", pct);
    $("#progressText").textContent = `${scenes[unlocked].dataset.name} · ${pct}% explored`;
  }

  $("#seeBtn").addEventListener("click", async () => {
    Music.start();
    $("#main").hidden = false;
    $("#progress").hidden = false;
    window.scrollTo(0, 0);
    intro.classList.add("leaving");
    FX.setMood("party");
    FX.burst(innerWidth / 2, innerHeight / 2, 200, 600);
    scenes[0].classList.add("entering");
    updateProgress();
    await wait(900);
    intro.hidden = true;
    document.body.classList.remove("locked");
    watchScenes();
  });

  $$(".next").forEach((btn) => btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.next);
    const index = scenes.indexOf(target);
    if (target.hidden) {
      target.hidden = false;
      target.classList.add("entering");
      target.addEventListener("animationend", (e) => { if (e.animationName === "enter") target.classList.remove("entering"); });
    }
    if (index > unlocked) { unlocked = index; updateProgress(); }
    const [x, y] = center(btn);
    FX.burst(x, y, 40, 260);
    // offsetTop ignores the entrance animation, so the heading lands in the right place
    requestAnimationFrame(() => window.scrollTo({ top: target.offsetTop, behavior }));
  }));

  /* which scene is on screen decides the background mood */
  let watching = false;
  function onScroll() {
    const mid = innerHeight / 2;
    const current = scenes.find((s) => {
      if (s.hidden) return false;
      const r = s.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
    if (current) {
      FX.setMood(current.dataset.ambient);
      FX.fireworks(current.id === "finale");
    }
    $("#topBtn").hidden = window.scrollY < innerHeight * .7;
  }
  function watchScenes() {
    if (watching) return;
    watching = true;
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  $("#topBtn").addEventListener("click", () => window.scrollTo({ top: 0, behavior }));
  $("#replayBtn").addEventListener("click", () => location.reload());
  history.scrollRestoration = "manual";

  /* reveal on scroll */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }
  }, { threshold: .15 });
  $$(".reveal").forEach((el) => io.observe(el));

  /* ================= music controls ================= */
  $("#playBtn").addEventListener("click", () => {
    const on = Music.toggle();
    $("#music").classList.toggle("paused", !on);
    $("#playBtn").setAttribute("aria-label", on ? "Pause music" : "Play music");
  });
  $("#muteBtn").addEventListener("click", () => {
    const muted = Music.toggleMute();
    $("#muteBtn").textContent = muted ? "🔇" : "🔊";
    $("#muteBtn").setAttribute("aria-label", muted ? "Unmute music" : "Mute music");
  });

  /* ================= SCENE 2: card ================= */
  $("#card").addEventListener("click", () => {
    const card = $("#card");
    const open = card.classList.toggle("open");
    card.setAttribute("aria-expanded", open);
    // let screen readers hear the message once it is visible
    card.setAttribute("aria-label", open ? $(".card-inside").textContent.replace(/\s+/g, " ") : "Open your birthday card");
    if (open) { const [x, y] = center(card); FX.burst(x, y, 90, 420); }
  });

  /* ================= SCENE 3: photos ================= */
  const captions = SITE.captions;
  const gallery = $("#gallery");
  const photos = captions.map(() => ({ src: "", file: "" }));
  const backNotes = ["You & me 💕", "Forever this 🥹", "Cutest ever 🌸", "My heart 💗", "Love you 😘", "Us ✨"];

  captions.forEach((caption, i) => {
    const holder = document.createElement("div");
    holder.className = "float";
    holder.style.cssText = `--rot:${2 + (i % 3) * 1.4}deg;--dur:${5 + (i % 4)}s;--delay:${-i * .9}s`;
    holder.innerHTML = `
      <button type="button" class="polaroid">
        <span class="p-inner">
          <span class="p-face"><span class="p-photo"></span><span class="p-label"></span></span>
          <span class="p-face p-back" aria-hidden="true">${backNotes[i % backNotes.length]}</span>
        </span>
      </button>`;
    gallery.appendChild(holder);
    holder.firstElementChild.addEventListener("click", () => (photos[i].src ? openBox(i) : chooseFor(i)));
  });

  function paint(i) {
    const btn = gallery.children[i].firstElementChild;
    const box = btn.querySelector(".p-photo");
    box.textContent = "";
    if (photos[i].src) {
      const img = new Image();
      img.src = photos[i].src;
      img.alt = captions[i];
      box.appendChild(img);
    } else {
      box.innerHTML = '<span class="p-empty"><b>📷</b>Add our photo</span>';
    }
    btn.querySelector(".p-label").textContent = photos[i].src ? captions[i] : `Memory #${i + 1}`;
    btn.setAttribute("aria-label", photos[i].src ? `Open photo: ${captions[i]}` : `Add photo ${i + 1}`);
  }

  // look for photos/1.jpg, photos/1.png ... committed to the repository
  function findFile(i) {
    const list = ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG"].map((e) => `photos/${i + 1}.${e}`);
    return new Promise((done) => {
      (function next(n) {
        if (n >= list.length) return done("");
        const img = new Image();
        img.onload = () => done(list[n]);
        img.onerror = () => next(n + 1);
        img.src = list[n];
      })(0);
    });
  }

  /* uploads are kept in IndexedDB on this device */
  const dbReady = new Promise((done) => {
    try {
      const req = indexedDB.open("kiku-memories", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("photos");
      req.onsuccess = () => done(req.result);
      req.onerror = () => done(null);
    } catch (e) { done(null); }
  });
  async function store(mode, action) {
    const db = await dbReady;
    if (!db) return undefined;
    return new Promise((done) => {
      const tx = db.transaction("photos", mode);
      const req = action(tx.objectStore("photos"));
      tx.oncomplete = () => done(req.result);
      tx.onerror = tx.onabort = () => done(undefined);
    });
  }

  function setBlob(i, blob) {
    if (photos[i].src.startsWith("blob:")) URL.revokeObjectURL(photos[i].src);
    photos[i].src = blob ? URL.createObjectURL(blob) : photos[i].file;
    paint(i);
  }

  async function loadPhotos() {
    photos.forEach((_, i) => paint(i));
    await Promise.all(photos.map(async (p, i) => {
      p.file = await findFile(i);
      const saved = await store("readonly", (s) => s.get(i));
      setBlob(i, saved);
    }));
  }

  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      return await new Promise((done) => canvas.toBlob(done, "image/jpeg", .86));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function addPhoto(i, file) {
    try {
      const blob = await shrink(file);
      await store("readwrite", (s) => s.put(blob, i));
      setBlob(i, blob);
    } catch (e) {
      alert(`Sorry, "${file.name}" could not be opened. Please try a JPG or PNG.`);
    }
  }

  let target = 0;
  function chooseFor(i) { target = i; $("#oneInput").click(); }
  $("#oneInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    await addPhoto(target, file);
    if (box.open) openBox(target);
  });

  // bulk: fill empty frames first, then replace from the start
  $("#bulkInput").addEventListener("change", async (e) => {
    const files = [...e.target.files].slice(0, photos.length);
    e.target.value = "";
    const empty = photos.map((p, i) => i).filter((i) => !photos[i].src);
    const filled = photos.map((p, i) => i).filter((i) => photos[i].src);
    const order = empty.concat(filled);
    for (let n = 0; n < files.length; n++) await addPhoto(order[n], files[n]);
  });

  $("#resetPhotos").addEventListener("click", async () => {
    if (!confirm("Remove the photos added on this device?")) return;
    await store("readwrite", (s) => s.clear());
    photos.forEach((_, i) => setBlob(i, null));
  });

  /* lightbox */
  const box = $("#lightbox");
  let shown = 0;
  function openBox(i) {
    shown = i;
    $("#lbImg").src = photos[i].src;
    $("#lbImg").alt = captions[i];
    $("#lbCap").textContent = captions[i];
    if (!box.open) box.showModal();
  }
  function stepBox(dir) {
    for (let n = 1; n <= photos.length; n++) {
      const i = (shown + dir * n + photos.length * n) % photos.length;
      if (photos[i].src) return openBox(i);
    }
  }
  $("#lbClose").addEventListener("click", () => box.close());
  $("#lbPrev").addEventListener("click", () => stepBox(-1));
  $("#lbNext").addEventListener("click", () => stepBox(1));
  $("#lbChange").addEventListener("click", () => chooseFor(shown));
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") stepBox(-1);
    if (e.key === "ArrowRight") stepBox(1);
  });
  loadPhotos();

  // now and then one polaroid flips over
  if (!FX.calm) {
    setInterval(() => {
      if ($("#memories").hidden || box.open || document.hidden) return;
      const card = gallery.children[(Math.random() * photos.length) | 0].firstElementChild;
      card.classList.add("flipped");
      setTimeout(() => card.classList.remove("flipped"), 2200);
    }, 2800);
  }

  /* ================= SCENE 4: days counter ================= */
  const today = new Date();
  $("#daysUs").textContent = Math.max(0, Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(2024, 11, 8)) / 864e5
  ));

  /* ================= SCENE 5: games ================= */
  let anger = 85;
  $$("[data-mood]").forEach((btn) => btn.addEventListener("click", () => {
    anger = Math.min(100, Math.max(0, anger + Number(btn.dataset.mood)));
    $("#meterFill").style.width = anger + "%";
    const [face, text] =
      anger === 0 ? ["🥰", "All melted! Mission successful. 💖"] :
      anger < 35 ? ["😊", "Almost smiling... I can see those dimples!"] :
      anger < 70 ? ["😒", "Still pretending to be angry."] :
      anger < 100 ? ["😠", "Danger level: handle with chocolate."] :
      ["🤬", "RUN. Jhagralu mode fully activated!"];
    $("#moodFace").textContent = face;
    $("#moodText").textContent = text;
    if (anger === 0) { const [x, y] = center($("#moodFace")); FX.burst(x, y, 80, 350); }
  }));

  const excuses = ["Think again 🥺", "Wrong button, baby 😜", "Not allowed! 🙅", "Catch me first 🏃", "Okay, only love now 💕"];
  let tries = 0;
  $("#yesAngry").addEventListener("click", () => {
    const yes = $("#yesAngry");
    $("#askText").textContent = excuses[tries % excuses.length];
    tries++;
    const side = tries % 2 ? -1 : 1;
    yes.style.translate = `${side * (20 + Math.random() * 40)}px ${(Math.random() - .5) * 110}px`;
    yes.style.scale = Math.max(.6, 1 - tries * .08);
    $("#noAngry").style.scale = Math.min(1.3, 1 + tries * .07);
    if (tries >= excuses.length) { yes.hidden = true; }
  });
  $("#noAngry").addEventListener("click", () => {
    $("#askText").textContent = "I knew it! I love you more, Jhagralu ❤️";
    const [x, y] = center($("#noAngry"));
    FX.burst(x, y, 110, 420);
  });

  /* ================= SCENE 7: nicknames ================= */
  const bubbleColors = ["#ffb3d4", "#d9bcff", "#bfe3ff", "#ffd0b5", "#ffe59a"];
  SITE.nicknames.forEach(([name, message], i) => {
    const holder = document.createElement("div");
    holder.className = "float";
    holder.style.cssText = `--rot:${3 + (i % 3) * 2}deg;--dur:${3.5 + (i % 5) * .7}s;--delay:${-i * .6}s;--c:${bubbleColors[i % 5]}`;
    holder.innerHTML = '<button type="button" class="bubble"><svg viewBox="0 0 100 92" preserveAspectRatio="none" aria-hidden="true"><path d="M50 91C18 70 2 52 2 30 2 13 14 2 28 2c10 0 18 5 22 13C54 7 62 2 72 2c14 0 26 11 26 28 0 22-16 40-48 61Z"/></svg><span></span></button>';
    const btn = holder.firstChild;
    btn.querySelector("span").textContent = name;
    btn.addEventListener("click", () => {
      btn.classList.remove("boing");
      void btn.offsetWidth; // restart the bounce
      btn.classList.add("boing");
      const p = document.createElement("p");
      p.textContent = `${name}: ${message}`;
      $("#nickMsg").replaceChildren(p);
      const [x, y] = center(btn);
      FX.burst(x, y, 24, 220);
    });
    $("#bubbles").appendChild(holder);
  });

  /* ================= SCENE 8: cake ================= */
  let blown = false;
  $("#blowBtn").addEventListener("click", async () => {
    const candles = $$(".candle");
    const wish = $("#wish");
    if (blown) {
      blown = false;
      candles.forEach((c) => c.classList.remove("out"));
      wish.textContent = "";
      wish.classList.remove("show");
      $("#blowBtn").textContent = "✨ Blow the Candles ✨";
      return;
    }
    blown = true;
    $("#blowBtn").disabled = true;
    for (const c of candles) { c.classList.add("out"); await wait(220); }
    await wait(500);
    const [x, y] = center($("#cakeArt"));
    FX.burst(x, y, 280, 700);
    setTimeout(() => FX.burst(x * .4, y, 90, 450), 300);
    setTimeout(() => FX.burst(x * 1.6, y, 90, 450), 500);
    wish.textContent = "Your wish is my favourite prayer. ❤️";
    wish.classList.add("show");
    $("#blowBtn").textContent = "🕯️ Light them again";
    $("#blowBtn").disabled = false;
  });

  /* ================= SCENE 9: waving headline ================= */
  const mega = $("#mega");
  const text = mega.textContent;
  let n = 0;
  mega.setAttribute("aria-label", text);
  mega.textContent = "";
  text.split(" ").forEach((word) => {
    const w = document.createElement("span");
    w.className = "word";
    w.setAttribute("aria-hidden", "true");
    const chars = word.startsWith("❤") ? [word] : [...word];
    for (const ch of chars) {
      const s = document.createElement("span");
      s.className = "ch";
      s.style.setProperty("--i", n++);
      s.textContent = ch;
      w.appendChild(s);
    }
    mega.append(w, " ");
  });
})();
