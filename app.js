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

const state = { current: null, playing: false };
let three = null; // the 3d scene api, once ready

const panel = $("#panel");
const panelBody = $("#panel-body");
const spotifyWrap = $("#spotify-wrap");

// menu
data.albums.forEach((a) =>
  $("#menu").append(
    h("button", { type: "button", "data-id": a.id, "aria-current": "false", onclick: () => selectAlbum(a.id, { scroll: true }) }, (a.menu || a.title).toLowerCase())
  )
);

// contact
$("#contact").append(
  ...data.contact.map((c) => h("a", { href: c.href, target: c.href.startsWith("mailto:") ? null : "_blank", rel: "noopener" }, c.label.toLowerCase()))
);

function renderPanel(album) {
  const list = h("ol", { class: "tracks" });
  album.tracks.forEach((t, i) => {
    const id = `notes-${album.id}-${i}`;
    const notes = h(
      "div",
      { class: "notes", id, hidden: "" },
      h("p", {}, t.notes),
      t.links && t.links.length
        ? h("ul", { class: "links" }, t.links.map((l) => h("li", {}, h("a", { href: l.href, target: "_blank", rel: "noopener" }, `${l.label} ↗`))))
        : null
    );
    const btn = h(
      "button",
      {
        class: "track",
        type: "button",
        "aria-expanded": "false",
        "aria-controls": id,
        onclick: () => {
          const open = btn.getAttribute("aria-expanded") === "true";
          btn.setAttribute("aria-expanded", String(!open));
          notes.hidden = open;
        },
      },
      h("span", { class: "track-num" }, String(i + 1).padStart(2, "0")),
      h("span", { class: "track-title" }, t.title),
      h("span", { class: "track-meta" }, t.meta || "")
    );
    list.append(h("li", {}, btn, notes));
  });
  panelBody.replaceChildren(h("h2", {}, album.title), album.blurb ? h("p", { class: "blurb" }, album.blurb) : null, list);
  panelBody.scrollTop = 0;
}

function selectAlbum(id, { scroll = false } = {}) {
  const album = data.albums.find((a) => a.id === id);
  if (!album) return;
  if (scroll) scrollToTop();
  document.querySelectorAll("#menu button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.id === id)));
  panel.hidden = false;
  if (state.current === album) return;
  state.current = album;
  setPlaying(false);
  renderPanel(album);
  cueSong(album);
  if (three) three.placeRecord(id);
  history.replaceState(null, "", `#${id}`);
}

function closePanel() {
  panel.hidden = true;
}
$("#panel-close").addEventListener("click", closePanel);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
});

// scroll all the way down = camera above the desk
function scrollToTop() {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (scrollY < max - 4) scrollTo({ top: max, behavior: reduceMotion ? "auto" : "smooth" });
}

function setPlaying(p) {
  state.playing = p;
  if (three) three.setPlaying(p);
}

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
const WIN = { x: 0, y: 1.8, z: -2.2, w: 1.5, h: 1.2 };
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
    Promise.all([document.fonts.load('800 64px "Fraunces"'), document.fonts.load('700 32px "DM Sans"')]),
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

  // rug
  const rugTex = tex(512, 512, (g, w) => {
    const c = w / 2;
    const rings = ["#5b3a5e", "#e89ab3", "#3b2634", "#d9b8ea", "#6b4677", "#f6bccd", "#4a2a3e"];
    for (let i = 0; i < rings.length; i++) {
      g.fillStyle = rings[i];
      g.beginPath();
      g.arc(c, c, c * (1 - i * 0.13), 0, Math.PI * 2);
      g.fill();
    }
    const r = rng(4);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.08})`;
      g.fillRect(r() * w, r() * w, 2, 2);
    }
  });
  const rug = mesh(new THREE.CircleGeometry(1.25, 64), std({ map: rugTex, roughness: 1, transparent: true }), { cast: false });
  rug.rotation.x = -Math.PI / 2;
  add(rug, 0, 0.004, -0.55);

  /* ── window ──────────────────────────────────────────────── */
  const skyTex = tex(900, 720, (g, w, hh) => {
    const r = rng(21);
    const grd = g.createLinearGradient(0, 0, 0, hh);
    grd.addColorStop(0, "#090c26");
    grd.addColorStop(0.5, "#231f4e");
    grd.addColorStop(0.8, "#5c3462");
    grd.addColorStop(1, "#9b5468");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = `rgba(255,245,235,${0.3 + r() * 0.7})`;
      g.beginPath();
      g.arc(r() * w, r() * hh * 0.7, r() * 1.6 + 0.3, 0, Math.PI * 2);
      g.fill();
    }
    const mx = w * 0.72;
    const my = hh * 0.24;
    const mg = g.createRadialGradient(mx, my, 20, mx, my, 160);
    mg.addColorStop(0, "rgba(255,236,214,.5)");
    mg.addColorStop(1, "rgba(255,236,214,0)");
    g.fillStyle = mg;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = "#fff1dc";
    g.beginPath();
    g.arc(mx, my, 40, 0, Math.PI * 2);
    g.fill();
    // hills + rooftops with warm windows
    g.fillStyle = "#1d1430";
    g.beginPath();
    g.moveTo(0, hh);
    for (let x = 0; x <= w; x += 30) g.lineTo(x, hh * 0.78 + Math.sin(x / 90) * 18 + Math.sin(x / 37) * 6);
    g.lineTo(w, hh);
    g.fill();
    let x = -10;
    while (x < w) {
      const bw = 50 + r() * 90;
      const bh = 50 + r() * 110;
      const top = hh - bh;
      g.fillStyle = "#100b18";
      g.fillRect(x, top, bw, bh);
      if (r() < 0.5) {
        g.beginPath();
        g.moveTo(x - 6, top);
        g.lineTo(x + bw / 2, top - 30 - r() * 20);
        g.lineTo(x + bw + 6, top);
        g.fill();
      }
      for (let wy = top + 14; wy < hh - 14; wy += 22)
        for (let wx = x + 10; wx < x + bw - 12; wx += 20)
          if (r() < 0.22) {
            g.fillStyle = r() < 0.7 ? "#ffcf8a" : "#f6bccd";
            g.fillRect(wx, wy, 8, 11);
          }
      x += bw + 4 + r() * 20;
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
  add(mesh(new THREE.BoxGeometry(WIN.w + 0.36, 0.045, 0.22), frameMat), WIN.x, WIN.y - WIN.h / 2 - t - 0.02, WIN.z + 0.11);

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
  const L = -(WIN.w + 0.9) / 2;
  const R = (WIN.w + 0.9) / 2;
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

  // little plant on the sill
  const potMat = std({ color: "#d98ca0", roughness: 0.8 });
  const leafMat = std({ color: "#6f8f60", roughness: 0.9 });
  function plant(x, y, z, s = 1) {
    const g = new THREE.Group();
    add(mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.12, 20), potMat), 0, 0.06, 0, g);
    const r = rng(Math.round(x * 100));
    for (let i = 0; i < 9; i++) {
      const leaf = mesh(new THREE.SphereGeometry(0.05, 10, 8), leafMat);
      leaf.scale.set(0.45, 1.6, 0.18);
      const a = (i / 9) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.04, 0.17 + r() * 0.05, Math.sin(a) * 0.04);
      leaf.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6);
      g.add(leaf);
    }
    g.scale.setScalar(s);
    return add(g, x, y, z);
  }
  plant(WIN.x - 0.5, WIN.y - WIN.h / 2 - 0.07, WIN.z + 0.12);

  // framed art on the wall, right of the window
  const artTex = tex(300, 380, (g, w, hh) => {
    g.fillStyle = "#f3e2d3";
    g.fillRect(0, 0, w, hh);
    const arch = (cx, cy, r, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(cx, cy, r, Math.PI, 0);
      g.lineTo(cx + r, hh);
      g.lineTo(cx - r, hh);
      g.fill();
    };
    arch(150, 250, 110, "#e89ab3");
    arch(150, 270, 78, "#b57fb8");
    arch(150, 290, 46, "#5b3a5e");
    g.fillStyle = "#f2a76b";
    g.beginPath();
    g.arc(220, 90, 30, 0, Math.PI * 2);
    g.fill();
  });
  const frameWood = std({ map: woodTex("#3a2016", "#1a0c06", "#5a3424", { seed: 12 }), roughness: 0.6 });
  add(mesh(new THREE.BoxGeometry(0.5, 0.62, 0.03), frameWood), 1.55, 1.85, WIN.z + 0.02);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.54), std({ map: artTex, roughness: 0.9 })), 1.55, 1.85, WIN.z + 0.04);

  // wall shelf with books on the left
  add(mesh(new THREE.BoxGeometry(0.8, 0.03, 0.2), frameWood), -1.6, 1.55, WIN.z + 0.1);
  const bookColors = ["#6b4677", "#e89ab3", "#efd9c3", "#b57fb8", "#5b3a5e", "#d98ca0"];
  let bx = -1.92;
  bookColors.forEach((c, i) => {
    const bw = 0.04 + (i % 3) * 0.012;
    const bh = 0.17 + ((i * 37) % 5) * 0.015;
    add(mesh(new THREE.BoxGeometry(bw, bh, 0.15), std({ color: c, roughness: 0.8 })), bx + bw / 2, 1.565 + bh / 2, WIN.z + 0.1);
    bx += bw + 0.006;
  });
  plant(-1.42, 1.565, WIN.z + 0.1, 0.8);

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
  const book = add(mesh(new THREE.BoxGeometry(0.2, 0.014, 0.27), std({ color: "#6b4677", roughness: 0.8 })), 0.66, DESK.top + 0.007, -1.33);
  book.rotation.y = 0.25;
  const pen = add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 8), std({ color: "#f6bccd" })), 0.69, DESK.top + 0.018, -1.33);
  pen.rotation.set(Math.PI / 2, 0, 0.9);

  /* ── turntable ───────────────────────────────────────────── */
  const TT = add(new THREE.Group(), 0.17, DESK.top, -1.36);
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
    g.font = `800 ${Math.round(s * 0.15)}px Fraunces, Georgia, serif`;
    const words = album.title.toLowerCase().split(" ");
    words.forEach((w, i) => g.fillText(w, pad, s * 0.08 + i * s * 0.15));
    g.font = `700 ${Math.round(s * 0.05)}px "DM Sans", sans-serif`;
    g.globalAlpha = 0.85;
    g.fillText(data.name.toLowerCase(), pad, s * 0.86);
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
    g.font = `800 ${Math.round(s * 0.05)}px Fraunces, Georgia, serif`;
    const words = album.title.toLowerCase().split(" ");
    words.forEach((w, i) => g.fillText(w, c, c - s * 0.06 + i * s * 0.055 - (words.length > 1 ? s * 0.01 : -s * 0.012)));
    g.font = `700 ${Math.round(s * 0.018)}px "DM Sans", sans-serif`;
    g.fillText("side a · 33⅓", c, c + s * 0.1);
    g.fillStyle = "#e8e1da";
    g.beginPath();
    g.arc(c, c, s * 0.008, 0, Math.PI * 2);
    g.fill();
  }

  const SLOTS = [
    { x: -0.6, z: -1.59, r: 0.1 },
    { x: -0.27, z: -1.6, r: -0.07 },
    { x: -0.62, z: -1.13, r: -0.08 },
    { x: -0.28, z: -1.12, r: 0.05 },
  ];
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
    sleeve.userData = { id: album.id, baseY, lift: 0 };
    sleeves.push(sleeve);

    const vinylTex = tex(512, 512, (g, s) => drawVinyl(g, s, album));
    const black = std({ color: "#141012", roughness: 0.4 });
    const disc = mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.003, 72), [black, std({ map: vinylTex, roughness: 0.35, metalness: 0.1 }), black]);
    disc.visible = false;
    scene.add(disc);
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
    return new THREE.Vector3(rec.sleeve.position.x, rec.sleeve.userData.baseY + 0.012, rec.sleeve.position.z);
  }
  function platterSpot() {
    const v = new THREE.Vector3(0, 0.0045, 0);
    return spinG.localToWorld(v);
  }

  function flyToPlatter(rec) {
    scene.attach(rec.disc);
    rec.disc.visible = true;
    const from = sleeveSpot(rec);
    const to = platterSpot();
    rec.disc.position.copy(from);
    rec.disc.rotation.set(0, 0, 0);
    rec.flying = true;
    tween(
      0.95,
      (k) => {
        const e = ease(k);
        rec.disc.position.lerpVectors(from, to, e);
        rec.disc.position.y += Math.sin(Math.PI * e) * 0.16;
        rec.disc.rotation.y = e * Math.PI * 1.5;
        rec.disc.rotation.z = Math.sin(Math.PI * e) * 0.25;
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
    rec.flying = true;
    tween(
      0.55,
      (k) => {
        const e = ease(k);
        rec.disc.position.lerpVectors(from, to, e);
        rec.disc.position.y += Math.sin(Math.PI * e) * 0.1;
      },
      () => {
        rec.disc.visible = false;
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

  let playing = false;
  function setPlayingVisual(p) {
    playing = p;
    ledMat.color.set(p ? "#ff8fbf" : "#5a2a3a");
  }

  /* ── camera: front of the room → above the desk ─────────── */
  const pose = { front: {}, top: {} };
  function computePoses() {
    const aspect = innerWidth / innerHeight;
    const portrait = aspect < 0.9;
    camera.fov = portrait ? 58 : 40;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    pose.front = portrait
      ? { pos: new THREE.Vector3(0.05, 1.5, 1.35), look: new THREE.Vector3(0, 1.32, -1.7), up: new THREE.Vector3(0, 1, 0) }
      : { pos: new THREE.Vector3(-0.15, 1.45, 1.2), look: new THREE.Vector3(0.05, 1.3, -1.6), up: new THREE.Vector3(0, 1, 0) };

    // the bit of desk with the records + turntable
    const cx = -0.19;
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
      d = Math.max(spanX / (0.6 * 2 * half * aspect), spanZ / (0.86 * 2 * half));
      const wWorld = 2 * d * half * aspect;
      target = new THREE.Vector3(cx + 0.18 * wWorld, DESK.top, cz);
      up = new THREE.Vector3(0, 0, -1);
    }
    pose.top = { pos: new THREE.Vector3(target.x, DESK.top + d, target.z + 0.001), look: target, up };

    // keep cover text upright for each orientation
    Object.values(records).forEach((r) => {
      r.coverTex.rotation = portrait ? -Math.PI / 2 : 0;
    });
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
    const o = hits[0].object;
    if (sleeves.includes(o)) return { sleeve: o };
    return { turntable: true };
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
    placeCamera(k);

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

    // sleeves: lift on hover; a soft wave inviting a click once we're above the desk
    const inviting = k > 0.95 && !state.current;
    sleeves.forEach((s, i) => {
      const goal = (s === hovered ? 0.018 : 0) + (inviting && !reduceMotion ? Math.max(0, Math.sin(time * 2.2 - i * 0.9)) * 0.007 : 0);
      s.userData.lift += (goal - s.userData.lift) * (1 - Math.exp(-dt * 10));
      s.position.y = s.userData.baseY + s.userData.lift;
    });

    // spin + tonearm
    const wantSpin = playing && onPlatter && !reduceMotion ? 3.49 : 0;
    spinSpeed += (wantSpin - spinSpeed) * (1 - Math.exp(-dt * 2.5));
    spinG.rotation.y -= spinSpeed * dt;
    const wantArm = playing && onPlatter ? ARM_PLAY : ARM_REST;
    armAngle += (wantArm - armAngle) * (1 - Math.exp(-dt * 2.2));
    arm.rotation.y = armAngle;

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
const fromHash = location.hash.slice(1);
if (fromHash) selectAlbum(fromHash);
