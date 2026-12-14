import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const data = window.PORTFOLIO;
const $ = (s) => document.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ════════════════════════════════════════════════════════════
   page ui (works even without webgl)
   ════════════════════════════════════════════════════════════ */

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) node.append(c.nodeType ? c : document.createTextNode(c));
  return node;
}

const state = { current: null, playing: false, picked: false, paperOpen: false };
try {
  state.picked = sessionStorage.getItem("picked") === "1";
} catch {}
let three = null; // the 3d scene api, once ready

const paper = $("#paper");
const paperScroll = $("#paper-scroll");
const spotifyWrap = $("#spotify-wrap");

// contact, as icons
const ICONS = {
  email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
  github: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  substack: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z"/></svg>',
};
$("#contact").append(
  ...data.contact.map((c) => {
    const key = c.label.toLowerCase();
    const a = h("a", { href: c.href, target: c.href.startsWith("mailto:") ? null : "_blank", rel: "noopener", "aria-label": key, title: key });
    a.innerHTML = ICONS[key] || key;
    return a;
  })
);
$("#hero").append(h("p", { class: "byline" }, data.byline), h("p", { class: "byline dim" }, data.byline2));

/* ── the paper: all four sections, one after another ───────── */

const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const projects = {}; // "edtech/liana" → { li, btn, body }

function renderMedia(m) {
  if (m.image) return h("figure", {}, h("img", { src: m.image, alt: m.alt || "", loading: "lazy" }), m.caption ? h("figcaption", {}, m.caption) : null);
  if (m.video)
    return h(
      "figure",
      {},
      h("video", {
        src: m.video,
        poster: m.poster || null,
        controls: "",
        preload: "none",
        playsinline: "",
        // the song pauses so the two don't play over each other
        onplay: () => state.playing && spotify.controller && spotify.controller.pause(),
      }),
      m.caption ? h("figcaption", {}, m.caption) : null
    );
  if (m.youtube)
    return h("div", { class: "embed" }, h("iframe", { src: `https://www.youtube-nocookie.com/embed/${m.youtube}`, title: m.caption || "video", allow: "fullscreen; picture-in-picture", loading: "lazy" }));
  if (m.embed) return h("div", { class: "embed" }, h("iframe", { src: m.embed, title: m.caption || "embed", allow: "fullscreen", loading: "lazy" }));
  return null;
}

function renderPaper() {
  const sections = data.albums.map((album) => {
    const list = h("ol", { class: "projects" });
    album.tracks.forEach((t) => {
      const key = `${album.id}/${slug(t.title)}`;
      const head = [h("span", { class: "p-title" }, t.title), h("span", { class: "p-meta" }, t.meta || "")];
      const summary = t.summary ? h("span", { class: "p-sum" }, t.summary) : null;
      const paras = (t.notes || "").split(/\n\s*\n/).filter(Boolean);
      const hasMore = paras.length || (t.links && t.links.length) || (t.media && t.media.length);
      if (!hasMore) {
        list.append(h("li", { id: key }, h("div", { class: "p-head static" }, ...head, summary)));
        return;
      }
      const body = h(
        "div",
        { class: "p-body", id: `body-${key}`, hidden: "" },
        ...(t.media || []).map(renderMedia),
        ...paras.map((p) => h("p", {}, p)),
        t.links && t.links.length
          ? h("ul", { class: "p-links" }, t.links.map((l) => h("li", {}, h("a", { href: l.href, target: "_blank", rel: "noopener" }, `${l.label} ↗`))))
          : null
      );
      const btn = h(
        "button",
        { class: "p-head", type: "button", "aria-expanded": "false", "aria-controls": `body-${key}`, onclick: () => toggleProject(key) },
        ...head,
        h("span", { class: "p-chev", "aria-hidden": "true" }),
        summary
      );
      const li = h("li", { id: key }, btn, body);
      projects[key] = { li, btn, body, album };
      list.append(li);
    });
    return h(
      "section",
      { class: "sec", id: album.id, "data-id": album.id },
      h("h2", {}, album.title),
      album.blurb ? h("p", { class: "blurb" }, album.blurb) : null,
      list
    );
  });
  paperScroll.replaceChildren(...sections);
}
renderPaper();

function toggleProject(key, open) {
  const p = projects[key];
  if (!p) return;
  const isOpen = p.btn.getAttribute("aria-expanded") === "true";
  const want = open ?? !isOpen;
  p.btn.setAttribute("aria-expanded", String(want));
  p.body.hidden = !want;
  history.replaceState(null, "", `#${want ? key : p.album.id}`);
}

// which section is the reader in? the last one whose top has passed the upper third
let jumping = 0; // while we scroll the paper ourselves, don't second-guess it
function sectionInView() {
  const line = paperScroll.scrollTop + paperScroll.clientHeight * 0.33;
  let id = data.albums[0].id;
  paperScroll.querySelectorAll(".sec").forEach((sec) => {
    if (sec.offsetTop <= line) id = sec.dataset.id;
  });
  // at the very bottom, it's the last one
  if (paperScroll.scrollTop + paperScroll.clientHeight >= paperScroll.scrollHeight - 4) id = data.albums[data.albums.length - 1].id;
  return id;
}
let scrollRaf = 0;
paperScroll.addEventListener(
  "scroll",
  () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      if (Date.now() < jumping) return;
      const id = sectionInView();
      if (!state.current || state.current.id !== id) {
        setCurrent(data.albums.find((a) => a.id === id));
        history.replaceState(null, "", `#${id}`);
      }
    });
  },
  { passive: true }
);

// each section is at least one paper-height tall, so a picked section shows on its own
// (kept to whole ruled lines so the text stays on the rules)
const LINE = 32;
function sizeSections() {
  if (paper.hidden) return;
  const h = Math.floor((paperScroll.clientHeight - LINE) / LINE) * LINE;
  paperScroll.style.setProperty("--sec-h", `${h}px`);
}
addEventListener("resize", sizeSections);

// pictures and videos take up a whole number of ruled lines, so the text after them stays on the lines
const snapFigures = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    target.style.marginBottom = "";
    const h = target.getBoundingClientRect().height;
    if (h) target.style.marginBottom = `${Math.ceil(h / LINE) * LINE - h + LINE}px`;
  }
});
paperScroll.querySelectorAll(".p-body figure, .p-body .embed").forEach((f) => snapFigures.observe(f));

// scroll position that puts an element one ruled line below the top of the paper
function topOf(el) {
  return paperScroll.scrollTop + el.getBoundingClientRect().top - paperScroll.getBoundingClientRect().top - LINE;
}

function openPaper() {
  paper.hidden = false;
  sizeSections();
  state.paperOpen = true;
  document.body.classList.add("paper-open");
}
function closePanel() {
  paper.hidden = true;
  state.paperOpen = false;
  document.body.classList.remove("paper-open");
}
$("#paper-close").addEventListener("click", closePanel);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
});

// put a record on the turntable; the old song stops, the new one waits for play
function setCurrent(album) {
  if (!album || state.current === album) return;
  state.current = album;
  setPlaying(false);
  cueSong(album);
  if (three) three.placeRecord(album.id);
}

// a record was picked (or a link opened): open the paper at that section
function selectAlbum(id, { scroll = false, project = null } = {}) {
  const album = data.albums.find((a) => a.id === id);
  if (!album) return;
  if (scroll) scrollToTop();
  if (!state.picked) {
    state.picked = true;
    try {
      sessionStorage.setItem("picked", "1");
    } catch {}
  }
  const wasOpen = state.paperOpen;
  openPaper();
  setCurrent(album);
  const key = project && projects[`${id}/${project}`] ? `${id}/${project}` : null;
  if (key) toggleProject(key, true);
  else history.replaceState(null, "", `#${id}`);
  const target = key ? projects[key].li : document.getElementById(id);
  jumping = Date.now() + 900;
  // first open: jump straight there; already reading: glide
  requestAnimationFrame(() => paperScroll.scrollTo({ top: topOf(target), behavior: wasOpen && !reduceMotion ? "smooth" : "auto" }));
}

// scroll all the way down = camera above the desk
function scrollToTop() {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (scrollY < max - 4) scrollTo({ top: max, behavior: reduceMotion ? "auto" : "smooth" });
}

function setPlaying(p) {
  state.playing = p;
  if (three) three.setPlaying(p);
  const np = $("#now-playing");
  np.classList.toggle("on", p);
  np.setAttribute("aria-label", p ? "pause" : "play");
}
$("#now-playing").addEventListener("click", () => togglePlay());

/* ── spotify: muted until the visitor presses play ─────────── */

const spotify = { api: null, controller: null, pendingUri: null, loading: false, lastUpdate: 0 };

window.onSpotifyIframeApiReady = (api) => {
  spotify.api = api;
  if (spotify.pendingUri) createController(spotify.pendingUri);
};

function createController(uri) {
  spotify.pendingUri = null;
  const target = document.createElement("div");
  $("#spotify").replaceChildren(target);
  spotify.api.createController(target, { uri, width: "100%", height: 80 }, (controller) => {
    spotify.controller = controller;
    controller.addListener("playback_update", (e) => {
      spotify.lastUpdate = Date.now();
      setPlaying(!e.data.isPaused);
    });
    if (spotify.pendingUri) {
      controller.loadUri(spotify.pendingUri);
      spotify.pendingUri = null;
    }
  });
}

function cueSong(album) {
  const uri = album.song && album.song.uri;
  spotifyWrap.hidden = !uri;
  $("#np-label").textContent = (album.song && album.song.label) || "";
  if (!uri) {
    if (spotify.controller) spotify.controller.pause();
    return;
  }
  if (spotify.controller) spotify.controller.loadUri(uri);
  else {
    spotify.pendingUri = uri;
    if (spotify.api) createController(uri);
    else if (!spotify.loading) {
      spotify.loading = true;
      const s = document.createElement("script");
      s.src = "https://open.spotify.com/embed/iframe-api/v1";
      s.async = true;
      document.head.append(s);
    }
  }
}

function togglePlay() {
  if (!state.current) return;
  if (spotify.controller && !spotifyWrap.hidden) {
    const pressed = Date.now();
    spotify.controller.togglePlay();
    setTimeout(() => {
      if (spotify.lastUpdate < pressed) setPlaying(!state.playing);
    }, 1500);
  } else setPlaying(!state.playing);
}

/* ════════════════════════════════════════════════════════════
   the room, in 3d
   ════════════════════════════════════════════════════════════ */

const DESK = { x: 0, z: -1.35, top: 0.78 };
const WIN = { x: 0.6, y: 1.8, z: -2.2, w: 1.5, h: 1.2 };
const BOARD = { x: -1.42, y: 1.82, w: 1.02, h: 0.74 };
const FONT = '"Outfit", system-ui, sans-serif';
const ARM_REST = 0.0;
const ARM_PLAY = -0.62;

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

async function init3D() {
  const canvas = $("#scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // canvas text needs the fonts first
  await Promise.race([
    Promise.all([document.fonts.load('600 64px "Outfit"'), document.fonts.load('400 32px "Outfit"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);

  const scene = new THREE.Scene();
  const night = new THREE.Color("#140c10");
  scene.background = night;
  scene.fog = new THREE.Fog(night, 5.5, 12);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.03, 40);

  /* ── canvas textures ─────────────────────────────────────── */
  const aniso = renderer.capabilities.getMaxAnisotropy();
  function tex(w, hgt, draw, { repeat, srgb = true } = {}) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = hgt;
    draw(c.getContext("2d"), w, hgt);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
  }

  function drawWood(g, w, hgt, base, dark, light, { planks = 0, seed = 1 } = {}) {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, hgt);
    for (let i = 0; i < 260; i++) {
      const y = r() * hgt;
      const amp = 2 + r() * 6;
      const freq = 1 + r() * 3;
      g.strokeStyle = r() < 0.55 ? dark : light;
      g.globalAlpha = 0.04 + r() * 0.12;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      for (let x = 0; x <= w; x += w / 24) {
        const yy = y + Math.sin((x / w) * Math.PI * 2 * freq + i) * amp;
        x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    if (planks) {
      const ph = hgt / planks;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = "rgba(0,0,0,.45)";
        g.fillRect(0, i * ph, w, 2);
        const seam = r() * w;
        g.fillRect(seam, i * ph, 2, ph);
        g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`;
        g.fillRect(0, i * ph + 2, w, ph - 2);
      }
    }
  }

  const woodTex = (base, dark, light, opts, repeat) =>
    tex(512, 512, (g, w, hh) => drawWood(g, w, hh, base, dark, light, opts), { repeat });

  const glowTex = tex(128, 128, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(255,255,255,.45)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, w);
  });
  function glow(color, size, opacity = 0.6) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    );
    s.scale.set(size, size, 1);
    return s;
  }

  const std = (o) => new THREE.MeshStandardMaterial(o);
  function mesh(geo, mat, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
  function add(obj, x = 0, y = 0, z = 0, parent = scene) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }

  /* ── lights ──────────────────────────────────────────────── */
  scene.add(new THREE.HemisphereLight("#7b5a8a", "#2a1810", 0.55));

  const moon = new THREE.DirectionalLight("#8f9cff", 0.55);
  moon.position.set(0.8, 3.2, -3.5);
  moon.target.position.set(0, DESK.top, DESK.z);
  scene.add(moon, moon.target);

  const LAMP = { x: 0.72, z: -1.68 };
  const bulbPos = new THREE.Vector3(LAMP.x, DESK.top + 0.42, LAMP.z);
  const lampGlow = new THREE.PointLight("#ffa866", 2.6, 6, 1.3);
  lampGlow.position.copy(bulbPos);
  scene.add(lampGlow);

  const lampSpot = new THREE.SpotLight("#ffb98a", 9, 5, 1.05, 0.85, 1.2);
  lampSpot.position.copy(bulbPos);
  lampSpot.target.position.set(-0.1, DESK.top, DESK.z);
  lampSpot.castShadow = true;
  lampSpot.shadow.mapSize.set(1024, 1024);
  lampSpot.shadow.bias = -0.0004;
  lampSpot.shadow.normalBias = 0.02;
  scene.add(lampSpot, lampSpot.target);

  // soft pink fill from the left so the shadows aren't black
  const fill = new THREE.PointLight("#d986b5", 0.9, 5, 1.5);
  fill.position.set(-1.6, 1.6, -0.6);
  scene.add(fill);

  /* ── room shell ──────────────────────────────────────────── */
  const floorTex = woodTex("#3a2218", "#1c0e08", "#5e3826", { planks: 8, seed: 3 }, [4, 4]);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std({ map: floorTex, roughness: 0.85 }), { cast: false });
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const wallTex = tex(
    256,
    256,
    (g, w) => {
      const r = rng(9);
      g.fillStyle = "#2e1b26";
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 2500; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,220,230"},${r() * 0.05})`;
        g.fillRect(r() * w, r() * w, 2, 2);
      }
      // tiny wallpaper flowers
      g.fillStyle = "rgba(246,188,205,.07)";
      for (let y = 0; y < w; y += 64)
        for (let x = (y / 64) % 2 ? 32 : 0; x < w; x += 64) {
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            g.beginPath();
            g.arc(x + 16 + Math.cos(a) * 5, y + 16 + Math.sin(a) * 5, 3.2, 0, Math.PI * 2);
            g.fill();
          }
        }
    },
    { repeat: [14, 6] }
  );
  const wallMat = std({ map: wallTex, roughness: 1 });
  add(mesh(new THREE.PlaneGeometry(16, 6), wallMat, { cast: false }), 0, 3, WIN.z);
  const leftWall = add(mesh(new THREE.PlaneGeometry(8, 6), wallMat, { cast: false }), -3.4, 3, 1.8);
  leftWall.rotation.y = Math.PI / 2;
  const rightWall = add(mesh(new THREE.PlaneGeometry(8, 6), wallMat, { cast: false }), 3.4, 3, 1.8);
  rightWall.rotation.y = -Math.PI / 2;

  // wood panelling on the lower wall
  const panelWood = std({ map: woodTex("#4a2a1c", "#22110a", "#6b4029", { seed: 5 }, [8, 1]), roughness: 0.8 });
  add(mesh(new THREE.BoxGeometry(16, 0.95, 0.04), panelWood), 0, 0.475, WIN.z + 0.02);
  add(mesh(new THREE.BoxGeometry(16, 0.045, 0.08), panelWood), 0, 0.97, WIN.z + 0.04);

  // rug: muted plum, a faint border and lattice, nothing loud
  const rugTex = tex(768, 512, (g, w, hh) => {
    const r = rng(4);
    g.fillStyle = "#33202b";
    g.fillRect(0, 0, w, hh);
    g.save();
    g.beginPath();
    g.rect(52, 52, w - 104, hh - 104);
    g.clip();
    g.strokeStyle = "rgba(246,188,205,.05)";
    g.lineWidth = 3;
    for (let d = -hh; d < w + hh; d += 46) {
      g.beginPath();
      g.moveTo(d, 0);
      g.lineTo(d + hh, hh);
      g.moveTo(d, hh);
      g.lineTo(d + hh, 0);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = "rgba(232,154,179,.16)";
    g.lineWidth = 8;
    g.strokeRect(30, 30, w - 60, hh - 60);
    g.strokeStyle = "rgba(217,184,234,.08)";
    g.lineWidth = 2;
    g.strokeRect(48, 48, w - 96, hh - 96);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.7 ? `rgba(0,0,0,${r() * 0.1})` : `rgba(255,220,230,${r() * 0.03})`;
      g.fillRect(r() * w, r() * hh, 2, 2);
    }
    g.strokeStyle = "rgba(240,220,200,.22)";
    g.lineWidth = 2;
    for (let y = 34; y < hh - 34; y += 7) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(18, y + 1);
      g.moveTo(w - 18, y);
      g.lineTo(w, y + 1);
      g.stroke();
    }
  });
  const rug = mesh(new THREE.PlaneGeometry(2.5, 1.66), std({ map: rugTex, roughness: 1 }), { cast: false });
  rug.rotation.x = -Math.PI / 2;
  add(rug, 0, 0.004, -0.75);

  /* ── window ──────────────────────────────────────────────── */
  // night sky over a new york skyline
  const skyTex = tex(1024, 820, (g, w, hh) => {
    const r = rng(21);
    const grd = g.createLinearGradient(0, 0, 0, hh);
    grd.addColorStop(0, "#070a22");
    grd.addColorStop(0.45, "#1b1a46");
    grd.addColorStop(0.72, "#43295a");
    grd.addColorStop(0.9, "#7a3d63");
    grd.addColorStop(1, "#a6566a");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 170; i++) {
      g.fillStyle = `rgba(255,245,235,${0.25 + r() * 0.7})`;
      g.beginPath();
      g.arc(r() * w, r() * hh * 0.5, r() * 1.5 + 0.3, 0, Math.PI * 2);
      g.fill();
    }
    // city glow
    const haze = g.createLinearGradient(0, hh * 0.5, 0, hh);
    haze.addColorStop(0, "rgba(255,150,170,0)");
    haze.addColorStop(1, "rgba(255,150,170,.2)");
    g.fillStyle = haze;
    g.fillRect(0, 0, w, hh);

    const Y = (f) => hh - f * hh; // height as a fraction of the window
    const lit = () => (r() < 0.75 ? "#ffd08a" : r() < 0.5 ? "#f6bccd" : "#fff4e6");
    function windows(x, top, bw, density, size = 5) {
      for (let wy = top + 8; wy < hh - 6; wy += size * 2.4)
        for (let wx = x + 5; wx < x + bw - 5; wx += size * 2)
          if (r() < density) {
            g.fillStyle = lit();
            g.fillRect(wx, wy, size, size * 1.3);
          }
    }

    // far layer: hazy blue-purple blocks
    let x = -20;
    while (x < w) {
      const bw = 26 + r() * 50;
      const bh = 0.12 + r() * 0.13;
      g.fillStyle = "#2c2552";
      g.fillRect(x, Y(bh), bw, hh);
      for (let wy = Y(bh) + 6; wy < hh; wy += 9)
        for (let wx = x + 4; wx < x + bw - 4; wx += 7)
          if (r() < 0.12) {
            g.fillStyle = "rgba(255,208,138,.35)";
            g.fillRect(wx, wy, 2, 3);
          }
      x += bw - 3;
    }

    const MID = "#120c20";
    // mid layer: ordinary towers, some with water towers on the roof
    x = -10;
    while (x < w) {
      const bw = 40 + r() * 70;
      const bh = 0.13 + r() * 0.16;
      const top = Y(bh);
      g.fillStyle = MID;
      g.fillRect(x, top, bw, hh);
      if (r() < 0.45) {
        const tx = x + 8 + r() * (bw - 30);
        g.fillRect(tx + 2, top - 6, 2, 6);
        g.fillRect(tx + 12, top - 6, 2, 6);
        g.fillRect(tx, top - 20, 16, 14);
        g.beginPath();
        g.moveTo(tx - 1, top - 20);
        g.lineTo(tx + 8, top - 27);
        g.lineTo(tx + 17, top - 20);
        g.fill();
      }
      windows(x, top, bw, 0.2);
      x += bw + 2 + r() * 10;
    }

    // empire state building
    const ex = w * 0.4;
    const tiers = [[104, 0.31], [80, 0.37], [60, 0.42], [44, 0.46], [30, 0.49], [18, 0.52]];
    tiers.forEach(([tw, f]) => {
      g.fillStyle = MID;
      g.fillRect(ex - tw / 2, Y(f), tw, hh);
    });
    windows(ex - 50, Y(0.31), 100, 0.28, 4);
    // its lit crown, in pink + lilac
    const crown = g.createLinearGradient(0, Y(0.53), 0, Y(0.45));
    crown.addColorStop(0, "#f6bccd");
    crown.addColorStop(1, "#b57fb8");
    g.fillStyle = crown;
    g.globalAlpha = 0.85;
    g.fillRect(ex - 14, Y(0.52), 28, Y(0.49) - Y(0.52));
    g.fillRect(ex - 21, Y(0.49), 42, 7);
    g.globalAlpha = 1;
    g.fillStyle = MID;
    g.fillRect(ex - 4, Y(0.585), 8, Y(0.52) - Y(0.585));
    g.fillRect(ex - 1, Y(0.64), 2, Y(0.585) - Y(0.64));
    const eg = g.createRadialGradient(ex, Y(0.52), 4, ex, Y(0.52), 70);
    eg.addColorStop(0, "rgba(246,188,205,.35)");
    eg.addColorStop(1, "rgba(246,188,205,0)");
    g.fillStyle = eg;
    g.fillRect(ex - 80, Y(0.62), 160, 140);

    // chrysler building: stacked arches + needle
    const cxb = w * 0.63;
    g.fillStyle = MID;
    g.fillRect(cxb - 26, Y(0.4), 52, hh);
    windows(cxb - 24, Y(0.4), 48, 0.3, 4);
    for (let i = 0; i < 6; i++) {
      const rr = 24 - i * 3.8;
      const cy = Y(0.4) - i * 13;
      g.fillStyle = MID;
      g.beginPath();
      g.arc(cxb, cy, rr, Math.PI, 0);
      g.fill();
      g.strokeStyle = "rgba(240,234,250,.75)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(cxb, cy - 2, rr - 3, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      // the little triangle windows
      g.fillStyle = "rgba(255,244,230,.85)";
      for (let k = -2; k <= 2; k++) {
        const a = Math.PI * 1.5 + k * 0.32;
        const px = cxb + Math.cos(a) * (rr - 7);
        const py = cy - 2 + Math.sin(a) * (rr - 7);
        g.beginPath();
        g.moveTo(px - 2, py + 2);
        g.lineTo(px + 2, py + 2);
        g.lineTo(px, py - 3);
        g.fill();
      }
    }
    g.fillStyle = MID;
    g.beginPath();
    g.moveTo(cxb - 3, Y(0.4) - 70);
    g.lineTo(cxb, Y(0.6));
    g.lineTo(cxb + 3, Y(0.4) - 70);
    g.fill();

    // one world trade centre, tapering to an antenna
    const wx = w * 0.86;
    g.fillStyle = "#150f26";
    g.beginPath();
    g.moveTo(wx - 32, hh);
    g.lineTo(wx - 32, Y(0.2));
    g.lineTo(wx - 17, Y(0.53));
    g.lineTo(wx + 17, Y(0.53));
    g.lineTo(wx + 32, Y(0.2));
    g.lineTo(wx + 32, hh);
    g.fill();
    g.fillStyle = "rgba(160,170,255,.12)";
    g.beginPath();
    g.moveTo(wx, Y(0.2));
    g.lineTo(wx - 17, Y(0.53));
    g.lineTo(wx, Y(0.53));
    g.fill();
    g.fillStyle = MID;
    g.fillRect(wx - 1.5, Y(0.62), 3, Y(0.53) - Y(0.62));
    windows(wx - 28, Y(0.22), 56, 0.12, 3);

    // red aviation lights
    g.fillStyle = "#ff5a6a";
    for (const [lx, f] of [[ex, 0.64], [cxb, 0.6], [wx, 0.62]]) {
      g.beginPath();
      g.arc(lx, Y(f), 2.2, 0, Math.PI * 2);
      g.fill();
    }
  });
  add(new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), new THREE.MeshBasicMaterial({ map: skyTex, fog: false })), WIN.x, WIN.y, WIN.z + 0.01);

  const frameMat = std({ color: "#cdb6a3", roughness: 0.7 });
  const fz = WIN.z + 0.05;
  const t = 0.07;
  add(mesh(new THREE.BoxGeometry(WIN.w + 2 * t, t, 0.09), frameMat), WIN.x, WIN.y + WIN.h / 2 + t / 2, fz);
  add(mesh(new THREE.BoxGeometry(WIN.w + 2 * t, t, 0.09), frameMat), WIN.x, WIN.y - WIN.h / 2 - t / 2, fz);
  add(mesh(new THREE.BoxGeometry(t, WIN.h, 0.09), frameMat), WIN.x - WIN.w / 2 - t / 2, WIN.y, fz);
  add(mesh(new THREE.BoxGeometry(t, WIN.h, 0.09), frameMat), WIN.x + WIN.w / 2 + t / 2, WIN.y, fz);
  add(mesh(new THREE.BoxGeometry(0.035, WIN.h, 0.05), frameMat), WIN.x, WIN.y, fz);
  add(mesh(new THREE.BoxGeometry(WIN.w, 0.035, 0.05), frameMat), WIN.x, WIN.y, fz);
  add(mesh(new THREE.BoxGeometry(WIN.w - 0.12, 0.045, 0.2), frameMat), WIN.x, WIN.y - WIN.h / 2 - t - 0.02, WIN.z + 0.1);

  // curtains + rod
  const curtainMat = std({ color: "#55284a", roughness: 1, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(0.5, 1.85, 40, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 30 + side) * 0.03);
    geo.computeVertexNormals();
    add(mesh(geo, curtainMat), WIN.x + side * (WIN.w / 2 + 0.22), WIN.y - 0.02, WIN.z + 0.16);
  }
  const brass = std({ color: "#c99a62", metalness: 0.7, roughness: 0.35 });
  const rod = add(mesh(new THREE.CylinderGeometry(0.012, 0.012, WIN.w + 1.1, 12), brass), WIN.x, WIN.y + WIN.h / 2 + 0.2, WIN.z + 0.18);
  rod.rotation.z = Math.PI / 2;

  // fairy lights draped under the rod
  const bulbs = [];
  const bulbColors = ["#ffd59e", "#f6bccd", "#e2c2f2", "#ffe7c2"];
  const wirePts = [];
  const L = WIN.x - (WIN.w + 0.9) / 2;
  const R = WIN.x + (WIN.w + 0.9) / 2;
  const loops = 3;
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const x = L + (R - L) * u;
    const y = WIN.y + WIN.h / 2 + 0.17 - Math.abs(Math.sin(u * Math.PI * loops)) * 0.16;
    wirePts.push(new THREE.Vector3(x, y, WIN.z + 0.2));
  }
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: "#2a1a12" }));
  scene.add(wire);
  for (let i = 4; i < wirePts.length - 2; i += 7) {
    const c = bulbColors[bulbs.length % bulbColors.length];
    const b = add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: c })), wirePts[i].x, wirePts[i].y - 0.02, wirePts[i].z);
    const gl = add(glow(c, 0.13, 0.7), b.position.x, b.position.y, b.position.z + 0.01);
    bulbs.push({ gl, phase: i * 0.7 });
  }

  // cork board on the wall: name + byline, pinned neatly
  const frameWood = std({ map: woodTex("#3a2016", "#1a0c06", "#5a3424", { seed: 12 }), roughness: 0.6 });
  const PX = 1400; // texture px per world unit
  const boardTex = tex(Math.round(BOARD.w * PX), Math.round(BOARD.h * PX), (g, w, hh) => {
    const r = rng(17);
    g.fillStyle = "#a9794f";
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 26000; i++) {
      const d = r();
      g.fillStyle = d < 0.5 ? `rgba(70,40,20,${r() * 0.35})` : `rgba(225,185,140,${r() * 0.3})`;
      g.fillRect(r() * w, r() * hh, 1 + r() * 2.5, 1 + r() * 2.5);
    }
    const shadow = (x, y, cw, ch, paper = "#fbf7f1") => {
      g.save();
      g.shadowColor = "rgba(30,15,8,.45)";
      g.shadowBlur = 16;
      g.shadowOffsetY = 6;
      g.fillStyle = paper;
      g.fillRect(x, y, cw, ch);
      g.restore();
    };
    const pin = (x, y) => {
      g.fillStyle = "rgba(0,0,0,.3)";
      g.beginPath();
      g.arc(x + 3, y + 5, 11, 0, Math.PI * 2);
      g.fill();
      const pg = g.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
      pg.addColorStop(0, "#c46a94");
      pg.addColorStop(1, "#6e2650");
      g.fillStyle = pg;
      g.beginPath();
      g.arc(x, y, 11, 0, Math.PI * 2);
      g.fill();
    };
    const wrap = (text, maxW) => {
      const words = text.split(" ");
      const lines = [];
      let line = "";
      for (const wd of words) {
        const test = line ? line + " " + wd : wd;
        if (g.measureText(test).width > maxW && line) {
          lines.push(line);
          line = wd;
        } else line = test;
      }
      lines.push(line);
      return lines;
    };
    // the name card
    const nx = w * 0.08, ny = hh * 0.1, nw = w * 0.84, nh = hh * 0.36;
    shadow(nx, ny, nw, nh);
    g.fillStyle = "#2b2127";
    g.textBaseline = "middle";
    let fs = nh * 0.5;
    g.font = `600 ${fs}px ${FONT}`;
    const name = (data.greeting || data.name).toLowerCase();
    while (g.measureText(name).width > nw * 0.86) g.font = `600 ${(fs *= 0.95)}px ${FONT}`;
    g.fillText(name, nx + nw * 0.07, ny + nh * 0.53);
    pin(nx + nw / 2, ny + 22);
    // the byline card, smaller, below and to the left
    const bx = w * 0.08, by = hh * 0.54, bw = w * 0.56, bh = hh * 0.38;
    shadow(bx, by, bw, bh, "#f9e3cd");
    g.textBaseline = "alphabetic";
    g.fillStyle = "#3a2d33";
    g.font = `400 ${bh * 0.19}px ${FONT}`;
    const lines = wrap(data.byline.toLowerCase(), bw * 0.86);
    const top = by + bh / 2 - ((lines.length - 1) * bh * 0.25) / 2 + bh * 0.06;
    lines.forEach((ln, i) => g.fillText(ln, bx + bw * 0.08, top + i * bh * 0.25));
    pin(bx + bw / 2, by + 22);
    // a small note: where i study
    if (data.byline2) {
      const cx = w * 0.68, cy = hh * 0.58, cw = w * 0.25, ch = hh * 0.3;
      g.save();
      g.shadowColor = "rgba(30,15,8,.45)";
      g.shadowBlur = 16;
      g.shadowOffsetY = 6;
      g.fillStyle = "#f3e6ea";
      g.fillRect(cx, cy, cw, ch);
      g.restore();
      g.fillStyle = "#7a2e5c";
      g.textBaseline = "middle";
      const f = ch * 0.2;
      g.font = `500 ${f}px ${FONT}`;
      const nl = wrap(data.byline2.toLowerCase(), cw * 0.84);
      g.textAlign = "center";
      nl.forEach((ln, i) => g.fillText(ln, cx + cw / 2, cy + ch * 0.56 + (i - (nl.length - 1) / 2) * f * 1.25));
      g.textAlign = "left";
      pin(cx + cw / 2, cy + 20);
    }
  });
  const bf = 0.045; // frame thickness
  add(mesh(new THREE.BoxGeometry(BOARD.w + 2 * bf, BOARD.h + 2 * bf, 0.035), frameWood), BOARD.x, BOARD.y, WIN.z + 0.02);
  add(
    mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), std({ map: boardTex, emissiveMap: boardTex, emissive: "#ffffff", emissiveIntensity: 0.32, roughness: 0.95 }), { cast: false }),
    BOARD.x,
    BOARD.y,
    WIN.z + 0.04
  );
  // a soft wash of light so it reads in the dark room
  const boardLight = new THREE.SpotLight("#ffd6b8", 2.2, 3.2, 0.5, 0.9, 1.4);
  boardLight.position.set(BOARD.x - 0.2, BOARD.y + 0.9, WIN.z + 1.1);
  boardLight.target.position.set(BOARD.x, BOARD.y, WIN.z);
  scene.add(boardLight, boardLight.target);

  // wall shelf under the cork board: books and a little plant
  const shelfY = BOARD.y - BOARD.h / 2 - 0.3;
  add(mesh(new THREE.BoxGeometry(0.8, 0.03, 0.2), frameWood), BOARD.x, shelfY, WIN.z + 0.1);
  const bookColors = ["#6b4677", "#e89ab3", "#efd9c3", "#b57fb8", "#5b3a5e", "#d98ca0"];
  let bx = BOARD.x - 0.32;
  bookColors.forEach((c, i) => {
    const bw = 0.04 + (i % 3) * 0.012;
    const bh = 0.17 + ((i * 37) % 5) * 0.015;
    add(mesh(new THREE.BoxGeometry(bw, bh, 0.15), std({ color: c, roughness: 0.8 })), bx + bw / 2, shelfY + 0.015 + bh / 2, WIN.z + 0.1);
    bx += bw + 0.006;
  });
  const potMat = std({ color: "#d98ca0", roughness: 0.8 });
  const leafMat = std({ color: "#6f8f60", roughness: 0.9 });
  const plant = add(new THREE.Group(), BOARD.x + 0.22, shelfY + 0.015, WIN.z + 0.1);
  add(mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.12, 20), potMat), 0, 0.06, 0, plant);
  const pr = rng(-142); // same leaves as the original shelf plant
  for (let i = 0; i < 9; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.05, 10, 8), leafMat);
    leaf.scale.set(0.45, 1.6, 0.18);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.04, 0.17 + pr() * 0.05, Math.sin(a) * 0.04);
    leaf.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6);
    plant.add(leaf);
  }
  plant.scale.setScalar(0.8);

  /* ── desk ────────────────────────────────────────────────── */
  const walnut = std({ map: woodTex("#6a3f27", "#2f170c", "#8c5a3a", { seed: 2 }), roughness: 0.55 });
  add(mesh(new RoundedBoxGeometry(1.9, 0.05, 0.95, 3, 0.012), walnut), DESK.x, DESK.top - 0.025, DESK.z);
  const legMat = std({ color: "#3b2216", roughness: 0.7 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(mesh(new THREE.BoxGeometry(0.05, DESK.top - 0.05, 0.05), legMat), DESK.x + sx * 0.89, (DESK.top - 0.05) / 2, DESK.z + sz * 0.42);
  add(mesh(new THREE.BoxGeometry(1.78, 0.08, 0.02), walnut), DESK.x, DESK.top - 0.09, DESK.z + 0.44);

  // lamp
  add(mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.02, 32), brass), LAMP.x, DESK.top + 0.01, LAMP.z);
  add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 10), brass), LAMP.x, DESK.top + 0.22, LAMP.z);
  const shadeMat = std({ color: "#f3d9c4", emissive: "#ffae70", emissiveIntensity: 0.9, roughness: 1, side: THREE.DoubleSide });
  add(mesh(new THREE.CylinderGeometry(0.075, 0.13, 0.16, 40, 1, true), shadeMat, { cast: false }), LAMP.x, DESK.top + 0.45, LAMP.z);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff1d6" })), bulbPos.x, bulbPos.y, bulbPos.z);
  add(glow("#ffb27a", 1.1, 0.35), LAMP.x, DESK.top + 0.44, LAMP.z);

  // mug + notebook
  const cream = std({ color: "#f3e4d6", roughness: 0.5 });
  add(mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 24), cream), 0.74, DESK.top + 0.045, -1.04);
  const handle = add(mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 20), cream), 0.785, DESK.top + 0.05, -1.04);
  handle.rotation.y = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), std({ color: "#4a2a1c", roughness: 0.2 })), 0.74, DESK.top + 0.085, -1.04).rotation.x = -Math.PI / 2;
  const book = add(mesh(new THREE.BoxGeometry(0.2, 0.014, 0.27), std({ color: "#6b4677", roughness: 0.8 })), 0.62, DESK.top + 0.007, -1.33);
  book.rotation.y = 0.25;
  const pen = add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 8), std({ color: "#f6bccd" })), 0.65, DESK.top + 0.018, -1.33);
  pen.rotation.set(Math.PI / 2, 0, 0.9);

  /* ── turntable ───────────────────────────────────────────── */
  const TT = add(new THREE.Group(), 0.22, DESK.top, -1.36);
  const oak = std({ map: woodTex("#c58b5b", "#8a5331", "#e0ad7d", { seed: 7 }), roughness: 0.5 });
  const plinth = add(mesh(new RoundedBoxGeometry(0.5, 0.075, 0.39, 4, 0.012), oak), 0, 0.0375, 0, TT);
  const roseGold = std({ color: "#d8ab9e", metalness: 0.75, roughness: 0.3 });
  const platter = add(mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.018, 64), roseGold), -0.06, 0.084, 0, TT);
  const spinG = add(new THREE.Group(), -0.06, 0.0935, 0, TT);
  add(mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.003, 64), std({ color: "#3b2634", roughness: 1 })), 0, 0.0015, 0, spinG);
  add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.026, 8), std({ color: "#e8e1da", metalness: 0.8, roughness: 0.2 })), -0.06, 0.1, 0, TT);

  const armMetal = std({ color: "#f1e3dc", metalness: 0.6, roughness: 0.3 });
  add(mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.03, 24), armMetal), 0.17, 0.09, -0.13, TT);
  add(mesh(new THREE.BoxGeometry(0.022, 0.03, 0.022), std({ color: "#5b3a3e" })), 0.172, 0.09, 0.15, TT);
  const arm = add(new THREE.Group(), 0.17, 0.112, -0.13, TT);
  const armTube = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.27, 10), armMetal);
  armTube.rotation.x = Math.PI / 2;
  add(armTube, 0, 0, 0.135, arm);
  add(mesh(new THREE.BoxGeometry(0.026, 0.012, 0.042), std({ color: "#5b3a5e", roughness: 0.5 })), 0, -0.008, 0.275, arm);
  const cw = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 16), std({ color: "#3a2a30", metalness: 0.5, roughness: 0.4 }));
  cw.rotation.x = Math.PI / 2;
  add(cw, 0, 0, -0.04, arm);
  arm.rotation.y = ARM_REST;

  add(mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.01, 24), cream), -0.2, 0.08, 0.15, TT);
  const ledMat = new THREE.MeshBasicMaterial({ color: "#5a2a3a" });
  add(new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), ledMat), -0.165, 0.078, 0.165, TT);

  /* ── records (sleeves on the desk) ───────────────────────── */
  function drawCover(g, s, album) {
    const c = album.colors;
    g.fillStyle = c.bg;
    g.fillRect(0, 0, s, s);
    g.save();
    if (album.pattern === "dots") {
      g.fillStyle = c.accent;
      g.globalAlpha = 0.55;
      for (let y = s * 0.45; y < s; y += s / 6)
        for (let x = s / 12; x < s; x += s / 6) {
          g.beginPath();
          g.arc(x, y, s / 26, 0, Math.PI * 2);
          g.fill();
        }
    } else if (album.pattern === "plaid") {
      g.fillStyle = c.accent;
      g.globalAlpha = 0.22;
      for (let i = 0; i < s; i += s / 7.5) {
        g.fillRect(i, 0, s / 40, s);
        g.fillRect(0, i, s, s / 40);
      }
    } else if (album.pattern === "lines") {
      g.strokeStyle = "rgba(91,58,94,.22)";
      g.lineWidth = 2;
      for (let y = s / 13; y < s; y += s / 13) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(s, y);
        g.stroke();
      }
      g.fillStyle = "#e89ab3";
      g.fillRect(s * 0.13, 0, 3, s);
    } else if (album.pattern === "grid") {
      g.strokeStyle = "rgba(251,230,238,.12)";
      g.lineWidth = 2;
      for (let i = 0; i < s; i += s / 10) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, s);
        g.moveTo(0, i);
        g.lineTo(s, i);
        g.stroke();
      }
      g.fillStyle = c.accent;
      g.beginPath();
      g.arc(s * 0.78, s * 0.78, s * 0.15, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.fillStyle = c.fg;
    g.textBaseline = "top";
    const pad = album.pattern === "lines" ? s * 0.19 : s * 0.08;
    g.font = `600 ${Math.round(s * 0.12)}px ${FONT}`;
    const words = album.title.toLowerCase().split(" ");
    words.forEach((w, i) => g.fillText(w, pad, s * 0.08 + i * s * 0.16));
    g.font = `500 ${Math.round(s * 0.045)}px ${FONT}`;
    g.globalAlpha = 0.85;
    g.fillText(data.name.toLowerCase(), pad, s * 0.84);
    g.globalAlpha = 1;
  }

  function drawVinyl(g, s, album) {
    const c = s / 2;
    g.fillStyle = "#141012";
    g.fillRect(0, 0, s, s);
    for (let r = c * 0.38; r < c * 0.98; r += 2.2) {
      g.strokeStyle = (Math.round(r) % 3 === 0) ? "#221b1e" : "#181214";
      g.lineWidth = 1;
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (const rr of [0.6, 0.78]) {
      g.strokeStyle = "#2e2427";
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(c, c, c * rr, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = album.colors.label;
    g.beginPath();
    g.arc(c, c, c * 0.34, 0, Math.PI * 2);
    g.fill();
    const n = parseInt(album.colors.label.slice(1), 16);
    const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    g.fillStyle = lum > 150 ? "#3a2230" : "#fbefe4";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${Math.round(s * 0.046)}px ${FONT}`;
    const words = album.title.toLowerCase().split(" ");
    words.forEach((w, i) => g.fillText(w, c, c - s * 0.02 + i * s * 0.068 - (words.length > 1 ? s * 0.045 : 0)));
    g.font = `500 ${Math.round(s * 0.02)}px ${FONT}`;
    g.fillText("side a · 33⅓", c, c + s * 0.1);
    g.fillStyle = "#e8e1da";
    g.beginPath();
    g.arc(c, c, s * 0.008, 0, Math.PI * 2);
    g.fill();
  }

  // two columns to the left of the turntable; each record peeks out of its sleeve towards it
  const SLOTS = [
    { x: -0.74, z: -1.59, r: 0.06 },
    { x: -0.36, z: -1.6, r: -0.05 },
    { x: -0.75, z: -1.13, r: -0.05 },
    { x: -0.37, z: -1.12, r: 0.04 },
  ];
  const PEEK = 0.085; // how far the record sticks out of its sleeve
  const records = {};
  const sleeves = [];
  data.albums.forEach((album, i) => {
    const slot = SLOTS[i % SLOTS.length];
    const coverTex = tex(512, 512, (g, s) => drawCover(g, s, album));
    coverTex.center.set(0.5, 0.5);
    const edge = std({ color: album.colors.bg, roughness: 0.7 });
    const coverMat = std({ map: coverTex, roughness: 0.6 });
    const sleeve = mesh(new THREE.BoxGeometry(0.31, 0.008, 0.31), [edge, edge, coverMat, edge, edge, edge]);
    const baseY = DESK.top + 0.004 + i * 0.0016;
    add(sleeve, slot.x, baseY, slot.z);
    sleeve.rotation.y = slot.r;
    sleeve.userData = { id: album.id, baseY, lift: 0, tilt: 0, slide: 0 };
    sleeves.push(sleeve);

    const vinylTex = tex(512, 512, (g, s) => drawVinyl(g, s, album));
    const black = std({ color: "#141012", roughness: 0.4 });
    const disc = mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.003, 72), [black, std({ map: vinylTex, roughness: 0.35, metalness: 0.1 }), black]);
    add(disc, PEEK, 0, 0, sleeve); // tucked inside, half pulled out
    records[album.id] = { album, sleeve, disc, coverTex };
  });

  /* ── record moves ────────────────────────────────────────── */
  const tweens = [];
  function tween(dur, update, done) {
    tweens.push({ t: 0, dur: reduceMotion ? 0.001 : dur, update, done });
  }
  let onPlatter = null;
  let pending = null;

  function sleeveSpot(rec) {
    const s = rec.sleeve;
    // where the disc rests when the sleeve lies flat
    const v = new THREE.Vector3(PEEK, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.rotation.y);
    return new THREE.Vector3(s.position.x + v.x, s.userData.baseY, s.position.z + v.z);
  }
  function platterSpot() {
    return spinG.localToWorld(new THREE.Vector3(0, 0.0045, 0));
  }

  function flyToPlatter(rec) {
    scene.attach(rec.disc);
    const from = rec.disc.position.clone();
    const to = platterSpot();
    const rotY = rec.disc.rotation.y;
    rec.flying = true;
    tween(
      0.95,
      (k) => {
        const e = ease(k);
        rec.disc.position.lerpVectors(from, to, e);
        rec.disc.position.y += Math.sin(Math.PI * e) * 0.16;
        rec.disc.rotation.set(0, rotY + e * Math.PI * 1.5, Math.sin(Math.PI * e) * 0.25);
      },
      () => {
        spinG.attach(rec.disc);
        rec.disc.position.set(0, 0.0045, 0);
        rec.disc.rotation.set(0, rec.disc.rotation.y, 0);
        rec.flying = false;
        onPlatter = rec;
        if (pending && pending !== rec) placeRecord(pending.album.id);
      }
    );
  }

  function backToSleeve(rec, then) {
    scene.attach(rec.disc);
    const from = rec.disc.position.clone();
    const to = sleeveSpot(rec);
    const rotFrom = rec.disc.rotation.y;
    const rotTo = rec.sleeve.rotation.y;
    rec.flying = true;
    tween(
      0.55,
      (k) => {
        const e = ease(k);
        rec.disc.position.lerpVectors(from, to, e);
        rec.disc.position.y += Math.sin(Math.PI * e) * 0.1;
        rec.disc.rotation.set(0, THREE.MathUtils.lerp(rotFrom, rotTo, e), 0);
      },
      () => {
        rec.sleeve.attach(rec.disc);
        rec.disc.position.set(PEEK, 0, 0);
        rec.disc.rotation.set(0, 0, 0);
        rec.flying = false;
        then && then();
      }
    );
  }

  function placeRecord(id) {
    const rec = records[id];
    if (!rec) return;
    pending = rec;
    if (Object.values(records).some((r) => r.flying)) return; // queued
    if (onPlatter === rec) return;
    pending = null;
    if (onPlatter) {
      const old = onPlatter;
      onPlatter = null;
      backToSleeve(old, () => flyToPlatter(rec));
    } else flyToPlatter(rec);
  }

  /* ── playing: led, floating notes, and a one-time "play some music" ─ */
  let playing = false;
  let hasPlayed = false;
  try {
    hasPlayed = sessionStorage.getItem("played") === "1";
  } catch {}
  function setPlayingVisual(p) {
    playing = p;
    ledMat.color.set(p ? "#ff8fbf" : "#5a2a3a");
    if (p && !hasPlayed) {
      hasPlayed = true;
      try {
        sessionStorage.setItem("played", "1");
      } catch {}
    }
  }

  function noteTex(kind) {
    return tex(128, 128, (g) => {
      g.fillStyle = "#fff";
      g.strokeStyle = "#fff";
      g.lineCap = "round";
      const head = (x, y) => {
        g.save();
        g.translate(x, y);
        g.rotate(-0.4);
        g.beginPath();
        g.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      g.lineWidth = 6;
      if (kind === 0) {
        head(48, 96);
        g.beginPath();
        g.moveTo(61, 92);
        g.lineTo(61, 22);
        g.quadraticCurveTo(70, 44, 92, 50);
        g.stroke();
      } else {
        head(34, 98);
        head(90, 86);
        g.beginPath();
        g.moveTo(47, 94);
        g.lineTo(47, 30);
        g.moveTo(103, 82);
        g.lineTo(103, 18);
        g.stroke();
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(47, 32);
        g.lineTo(103, 20);
        g.stroke();
      }
    });
  }
  const noteTexes = [noteTex(0), noteTex(1)];
  const noteColors = ["#f6bccd", "#e2c2f2", "#ffd9b0", "#fbefe4"];
  const notes = [];
  let noteTimer = 0;
  function spawnNote() {
    const m = new THREE.SpriteMaterial({
      map: noteTexes[notes.length % 2],
      color: noteColors[Math.floor(Math.random() * noteColors.length)],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    const sp = new THREE.Sprite(m);
    const a = Math.random() * Math.PI * 2;
    const start = spinG.localToWorld(new THREE.Vector3(Math.cos(a) * 0.08, 0.02, Math.sin(a) * 0.08));
    sp.position.copy(start);
    sp.scale.setScalar(0.001);
    scene.add(sp);
    notes.push({ sp, start, a, age: 0, life: 2.8, size: 0.065 + Math.random() * 0.025, sway: Math.random() * 6 });
  }

  // pulsing ring round the platter, only until the first play
  const hintRing = add(
    new THREE.Mesh(new THREE.RingGeometry(0.172, 0.19, 72), new THREE.MeshBasicMaterial({ color: "#f6bccd", transparent: true, opacity: 0, depthWrite: false })),
    -0.06,
    0.097,
    0,
    TT
  );
  hintRing.rotation.x = -Math.PI / 2;
  const hintEl = $("#play-hint");
  const pickEl = $("#pick-hint");
  // middle of the four sleeves, for the first-visit "pick a record"
  const pickCenter = new THREE.Vector3(SLOTS.reduce((a, s) => a + s.x, 0) / 4, DESK.top + 0.02, SLOTS.reduce((a, s) => a + s.z, 0) / 4);
  const hintAnchor = new THREE.Vector3();
  const screenDown = new THREE.Vector3();
  let hintOn = 0;

  /* ── camera: front of the room → above the desk ─────────── */
  const pose = { front: {}, top: {} };
  let isPortrait = false;
  let paperT = 0; // 0 = whole desk, 1 = strip above the paper (phones)
  let coverTurn = null;
  function computePoses() {
    const aspect = innerWidth / innerHeight;
    const portrait = aspect < 0.9;
    camera.fov = portrait ? 58 : 40;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    pose.front = portrait
      ? { pos: new THREE.Vector3(0.32, 1.88, 1.35), look: new THREE.Vector3(0.3, 1.78, -1.7), up: new THREE.Vector3(0, 1, 0) }
      : (() => {
          // fit from the left curtain to the cork board, with a little air
          const left = Math.min(WIN.x - WIN.w / 2 - 0.5, BOARD.x - BOARD.w / 2 - 0.1);
          const right = Math.max(WIN.x + WIN.w / 2 + 0.5, BOARD.x + BOARD.w / 2 + 0.1);
          const mid = (left + right) / 2;
          const dist = Math.max(3.4, (right - left) / 2 / (half * aspect) + 0.1);
          return { pos: new THREE.Vector3(mid - 0.15, 1.56, WIN.z + dist), look: new THREE.Vector3(mid, 1.48, -1.6), up: new THREE.Vector3(0, 1, 0) };
        })();

    // the bit of desk with the records + turntable
    const cx = -0.21;
    const cz = -1.36;
    const spanX = 1.45;
    const spanZ = 1.0;
    let target;
    let up;
    let d;
    if (portrait) {
      // turn the view so the long side of the desk runs up the screen
      d = Math.max(spanX / (0.52 * 2 * half), spanZ / (0.92 * 2 * half * aspect));
      const hWorld = 2 * d * half;
      target = new THREE.Vector3(cx - 0.2 * hWorld, DESK.top, cz);
      up = new THREE.Vector3(1, 0, 0);
    } else {
      // leave room on the right for the liner notes
      d = Math.max(spanX / (0.48 * 2 * half * aspect), spanZ / (0.86 * 2 * half));
      const wWorld = 2 * d * half * aspect;
      target = new THREE.Vector3(cx + 0.24 * wWorld, DESK.top, cz);
      up = new THREE.Vector3(0, 0, -1);
    }
    pose.topClosed = { pos: new THREE.Vector3(target.x, DESK.top + d, target.z + 0.001), look: target.clone(), up: up.clone() };
    pose.top = { pos: pose.topClosed.pos.clone(), look: pose.topClosed.look.clone(), up: pose.topClosed.up.clone() };
    isPortrait = portrait;
    if (portrait) {
      // with the paper open, the desk becomes a slim strip across the top of the screen
      const ds = (spanX + 0.08) / (2 * half * aspect);
      const hW = 2 * ds * half;
      const t2 = new THREE.Vector3(cx, DESK.top, cz + (0.5 - 0.17) * hW);
      pose.topStrip = { pos: new THREE.Vector3(t2.x, DESK.top + ds, t2.z + 0.001), look: t2, up: new THREE.Vector3(0, 0, -1) };
    }
    coverTurn = null; // re-apply below
    renderer.setSize(innerWidth, innerHeight, false);
  }
  computePoses();
  addEventListener("resize", computePoses);

  let pTarget = 0;
  let p = 0;
  const hero = $("#hero");
  const cue = $("#scroll-cue");
  function readScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    pTarget = max > 0 ? clamp01(scrollY / max) : 0;
  }
  addEventListener("scroll", readScroll, { passive: true });
  readScroll();
  p = pTarget;

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const camUp = new THREE.Vector3();
  function placeCamera(k) {
    const e = ease(k);
    const ey = 1 - Math.pow(1 - k, 2.2); // rise a little faster than we move in: a gentle arc
    const a = pose.front;
    const b = pose.top;
    camPos.set(
      THREE.MathUtils.lerp(a.pos.x, b.pos.x, e),
      THREE.MathUtils.lerp(a.pos.y, b.pos.y, ey),
      THREE.MathUtils.lerp(a.pos.z, b.pos.z, e)
    );
    camLook.lerpVectors(a.look, b.look, e);
    camUp.lerpVectors(a.up, b.up, smooth(0.35, 1, k)).normalize();
    camera.position.copy(camPos);
    camera.up.copy(camUp);
    camera.lookAt(camLook);
  }

  /* ── pointer ─────────────────────────────────────────────── */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  const hitTT = [plinth, platter, spinG];
  function pick(ev) {
    ndc.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...sleeves, ...hitTT], true);
    if (!hits.length) return null;
    for (let o = hits[0].object; o; o = o.parent) {
      if (sleeves.includes(o)) return { sleeve: o };
      if (hitTT.includes(o)) return { turntable: true };
    }
    return null;
  }
  canvas.addEventListener("pointermove", (ev) => {
    if (ev.pointerType === "touch") return;
    const hit = pick(ev);
    hovered = hit && hit.sleeve ? hit.sleeve : null;
    canvas.classList.toggle("hovering", !!hit && (!!hit.sleeve || (!!hit.turntable && !!onPlatter)));
  });
  canvas.addEventListener("pointerleave", () => {
    hovered = null;
    canvas.classList.remove("hovering");
  });
  canvas.addEventListener("click", (ev) => {
    const hit = pick(ev);
    if (!hit) return;
    if (hit.sleeve) selectAlbum(hit.sleeve.userData.id, { scroll: true });
    else if (hit.turntable && onPlatter) togglePlay();
  });

  /* ── loop ────────────────────────────────────────────────── */
  const clock = new THREE.Clock();
  let spinSpeed = 0;
  let armAngle = ARM_REST;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    p += (pTarget - p) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4.5));
    const k = smooth(0, 0.96, p);

    // phones: slide the desk up into a strip while the paper is open
    const wantT = isPortrait && state.paperOpen ? 1 : 0;
    paperT += (wantT - paperT) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 5));
    if (isPortrait) {
      const e = ease(paperT);
      pose.top.pos.lerpVectors(pose.topClosed.pos, pose.topStrip.pos, e);
      pose.top.look.lerpVectors(pose.topClosed.look, pose.topStrip.look, e);
      pose.top.up.lerpVectors(pose.topClosed.up, pose.topStrip.up, e).normalize();
    }
    // keep cover text upright, whichever way the desk is turned
    const turn = isPortrait && paperT < 0.5 ? -Math.PI / 2 : 0;
    if (turn !== coverTurn) {
      coverTurn = turn;
      Object.values(records).forEach((r) => (r.coverTex.rotation = turn));
    }
    placeCamera(k);

    // the paper belongs to the view from above
    if (state.paperOpen) {
      const vis = smooth(0.8, 0.97, k);
      paper.style.opacity = String(vis);
      paper.style.visibility = vis < 0.02 ? "hidden" : "";
      paper.inert = vis < 0.5;
    }

    hero.style.opacity = String(1 - smooth(0, 0.22, p));
    hero.style.transform = `translateY(${-p * 120}px)`;
    cue.style.opacity = String(1 - smooth(0, 0.05, p));

    // tweens
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const kk = Math.min(1, tw.t / tw.dur);
      tw.update(kk);
      if (kk >= 1) {
        tweens.splice(i, 1);
        tw.done && tw.done();
      }
    }

    // sleeves: the edge nearest the turntable lifts, and the record slides out a little,
    // in a slow wave once we're above the desk, and more on hover
    const above = k > 0.95;
    sleeves.forEach((s, i) => {
      const u = s.userData;
      const rec = records[u.id];
      const full = rec.disc.parent === s;
      const wave = above && full && !reduceMotion ? Math.max(0, Math.sin(time * 1.8 - i * 1.1)) * (state.current ? 0.025 : 0.055) : 0;
      const hov = s === hovered;
      const blend = 1 - Math.exp(-dt * 9);
      u.tilt += ((hov ? 0.1 : wave) - u.tilt) * blend;
      u.lift += ((hov ? 0.01 : 0) - u.lift) * blend;
      u.slide += ((hov && full ? 0.035 : 0) - u.slide) * blend;
      s.rotation.z = u.tilt;
      s.position.y = u.baseY + u.lift + Math.sin(u.tilt) * 0.155;
      if (full) rec.disc.position.x = PEEK + u.slide;
    });

    // spin + tonearm
    const wantSpin = playing && onPlatter && !reduceMotion ? 3.49 : 0;
    spinSpeed += (wantSpin - spinSpeed) * (1 - Math.exp(-dt * 2.5));
    spinG.rotation.y -= spinSpeed * dt;
    const wantArm = playing && onPlatter ? ARM_PLAY : ARM_REST;
    armAngle += (wantArm - armAngle) * (1 - Math.exp(-dt * 2.2));
    arm.rotation.y = armAngle;

    // little music notes drifting up out of the record while it plays
    if (playing && onPlatter && spinSpeed > 1 && !reduceMotion) {
      noteTimer += dt;
      if (noteTimer > 0.5) {
        noteTimer = 0;
        spawnNote();
      }
    }
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      n.age += dt;
      const t = n.age / n.life;
      if (t >= 1) {
        scene.remove(n.sp);
        n.sp.material.dispose();
        notes.splice(i, 1);
        continue;
      }
      n.sp.position.set(
        n.start.x + Math.cos(n.a) * t * 0.14 + Math.sin(n.age * 2.2 + n.sway) * 0.02,
        n.start.y + t * 0.32,
        n.start.z + Math.sin(n.a) * t * 0.14
      );
      n.sp.material.opacity = 0.9 * smooth(0, 0.15, t) * (1 - smooth(0.6, 1, t));
      n.sp.material.rotation = Math.sin(n.age * 1.7 + n.sway) * 0.35;
      n.sp.scale.setScalar(n.size * (0.6 + 0.6 * t));
    }

    // "play some music": until the very first play, and only once we're above the desk
    const wantHint = onPlatter && !playing && !hasPlayed && k > 0.85 ? 1 : 0;
    hintOn += (wantHint - hintOn) * (1 - Math.exp(-dt * 5));
    hintRing.material.opacity = hintOn * (0.3 + 0.3 * Math.sin(time * 3.2));
    hintRing.scale.setScalar(1 + 0.025 * Math.sin(time * 3.2));
    hintEl.classList.toggle("show", wantHint === 1);
    if (hintOn > 0.01) {
      // just below the record on screen, whichever way the view is turned
      hintAnchor.set(-0.06, 0.1, 0);
      TT.localToWorld(hintAnchor);
      hintAnchor.addScaledVector(screenDown.set(0, -1, 0).applyQuaternion(camera.quaternion), 0.215).project(camera);
      const hx = (hintAnchor.x * 0.5 + 0.5) * innerWidth;
      const hy = (-hintAnchor.y * 0.5 + 0.5) * innerHeight;
      hintEl.style.transform = `translate(${hx}px, ${hy}px) translate(-50%, -50%)`;
    }

    // first visit: say the records can be picked, until one is
    const wantPick = !state.picked && !state.current && k > 0.85;
    pickEl.classList.toggle("show", wantPick);
    if (wantPick) {
      // just past the bottom edge of the record pile on screen
      hintAnchor.copy(pickCenter).addScaledVector(screenDown.set(0, -1, 0).applyQuaternion(camera.quaternion), 0.5).project(camera);
      const px = (hintAnchor.x * 0.5 + 0.5) * innerWidth;
      const py = (-hintAnchor.y * 0.5 + 0.5) * innerHeight;
      pickEl.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
    }

    // twinkle + lamp flicker
    bulbs.forEach((b) => (b.gl.material.opacity = 0.45 + 0.3 * (0.5 + 0.5 * Math.sin(time * 1.6 + b.phase))));
    lampGlow.intensity = 2.6 + Math.sin(time * 7) * 0.03 + Math.sin(time * 2.3) * 0.05;

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { placeRecord, setPlaying: setPlayingVisual };
}

init3D()
  .then((api) => {
    three = api;
    canvas_ready();
  })
  .catch((err) => {
    console.error(err);
    document.body.classList.add("no-webgl");
  });

function canvas_ready() {
  if (state.current) three.placeRecord(state.current.id);
  if (state.playing) three.setPlaying(true);
}

// deep link: /#writer
const [fromHash, fromProject] = decodeURIComponent(location.hash.slice(1)).split("/");
// a shared link (#student or #student/cleanhands) glides down to the desk and opens it there
if (fromHash) selectAlbum(fromHash, { scroll: true, project: fromProject || null });
