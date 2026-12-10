(() => {
  const data = window.PORTFOLIO;
  const $ = (sel) => document.querySelector(sel);
  const SVG_NS = "http://www.w3.org/2000/svg";

  const tt = $("#turntable");
  const drop = $("#drop");
  const card = $("#card");
  const front = $("#front");
  const back = $("#back");
  const nowText = $("#now-text");
  const playBtn = $("#playbtn");
  const playIcon = $("#playicon");
  const spotifyWrap = $("#spotify-wrap");
  const spotifyMount = $("#spotify");

  let current = null;
  let playing = false;
  let flipTimer = null;

  // ── tiny DOM helper ──────────────────────────────────────────
  function h(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") node.className = v;
      else if (k === "style") Object.assign(node.style, v);
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null) node.setAttribute(k, v);
    }
    for (const c of children.flat()) {
      if (c == null) continue;
      node.append(c.nodeType ? c : document.createTextNode(c));
    }
    return node;
  }

  function coverVars(album) {
    const c = album.colors;
    return `--c-bg:${c.bg};--c-fg:${c.fg};--c-accent:${c.accent};--label:${c.label}`;
  }

  function cover(album) {
    return h(
      "div",
      { class: "cover", "data-pattern": album.pattern, style: null },
      h("div", { class: "cover-art" }),
      h("div", { class: "cover-title" }, album.title),
      h("div", { class: "cover-artist" }, data.name)
    );
  }
  function withVars(node, album) {
    node.setAttribute("style", coverVars(album));
    return node;
  }

  // ── turntable decoration ─────────────────────────────────────
  (function drawRecord() {
    const grooves = $("#grooves");
    for (let r = 58; r <= 147; r += 2.1) {
      const band = r > 110 && r < 113 || r > 84 && r < 87; // gaps between "tracks"
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", 210);
      c.setAttribute("cy", 200);
      c.setAttribute("r", r.toFixed(1));
      c.setAttribute("fill", "none");
      c.setAttribute("stroke", band ? "#33282c" : Math.round(r) % 2 ? "#211a1d" : "#1a1416");
      c.setAttribute("stroke-width", band ? "1.6" : "0.9");
      grooves.append(c);
    }
    const strobe = $("#strobe");
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const d = document.createElementNS(SVG_NS, "circle");
      d.setAttribute("cx", (210 + Math.cos(a) * 158).toFixed(2));
      d.setAttribute("cy", (200 + Math.sin(a) * 158).toFixed(2));
      d.setAttribute("r", "1.3");
      d.setAttribute("fill", i % 2 ? "#a77f86" : "#f6bccd");
      strobe.append(d);
    }
  })();

  // ── fairy lights strung across the top of the room ──────────
  function drawLights() {
    const svg = $("#lights");
    if (!svg) return;
    const w = window.innerWidth;
    svg.setAttribute("viewBox", `0 0 ${w} 74`);
    svg.replaceChildren();
    const colors = ["#ffd59e", "#f6bccd", "#e2c2f2", "#ffe7c2"];
    const span = Math.max(220, w / Math.round(w / 300)); // one loop per ~300px
    const top = 6;
    const sag = 34;
    let d = "";
    const bulbs = [];
    for (let x0 = -10; x0 < w + 10; x0 += span) {
      const x1 = x0 + span;
      d += `${d ? "" : `M${x0} ${top}`} Q${x0 + span / 2} ${top + sag * 2} ${x1} ${top} `;
      for (let t = 0.12; t < 0.95; t += 0.19) {
        // point on the quadratic curve
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * (x0 + span / 2) + t ** 2 * x1;
        const y = (1 - t) ** 2 * top + 2 * (1 - t) * t * (top + sag * 2) + t ** 2 * top;
        bulbs.push([x, y]);
      }
    }
    const wire = document.createElementNS(SVG_NS, "path");
    wire.setAttribute("d", d);
    wire.setAttribute("class", "wire");
    svg.append(wire);
    bulbs.forEach(([x, y], i) => {
      const color = colors[i % colors.length];
      const g = document.createElementNS(SVG_NS, "g");
      if (i % 3 === 1) {
        g.setAttribute("class", "twinkle");
        g.style.animationDelay = `${(i * 0.37) % 3}s`;
      }
      g.innerHTML =
        `<circle class="glow" cx="${x}" cy="${y + 9}" r="11" fill="${color}"/>` +
        `<rect x="${x - 2.5}" y="${y - 1}" width="5" height="5" rx="1" fill="#2a1a12"/>` +
        `<ellipse cx="${x}" cy="${y + 9}" rx="4.2" ry="6" fill="${color}"/>` +
        `<ellipse cx="${x - 1.3}" cy="${y + 7}" rx="1.2" ry="2" fill="#fff" opacity=".7"/>`;
      svg.append(g);
    });
  }
  drawLights();
  let lightsTimer;
  window.addEventListener("resize", () => {
    clearTimeout(lightsTimer);
    lightsTimer = setTimeout(drawLights, 150);
  });

  function setLabel(album) {
    $("#label").setAttribute("fill", album.colors.label);
    drop.style.color = readableOn(album.colors.label);
    $("#label-name").textContent = data.name.toUpperCase();
    const title = $("#label-title");
    title.replaceChildren();
    // keep the words clear of the spindle hole in the middle (y = 200)
    const words = album.title.split(" ").slice(0, 2);
    const lineY = words.length > 1 ? [191, 222] : [192];
    words.forEach((w, i) => {
      const t = document.createElementNS(SVG_NS, "tspan");
      t.setAttribute("x", 210);
      t.setAttribute("y", lineY[i]);
      t.textContent = w;
      title.append(t);
    });
    $("#label-side").setAttribute("y", words.length > 1 ? 240 : 222);
  }

  function readableOn(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#3a2230" : "#fbefe4";
  }

  // ── play state ───────────────────────────────────────────────
  function setPlaying(p) {
    playing = p;
    tt.classList.toggle("is-playing", p);
    playBtn.setAttribute("aria-pressed", String(p));
    playIcon.setAttribute(
      "d",
      p ? "M419 343 h5 v18 h-5 Z M428 343 h5 v18 h-5 Z" : "M420 343 L434 352 L420 361 Z"
    );
    renderNow();
  }

  function renderNow() {
    nowText.replaceChildren();
    if (!current) {
      nowText.append("The turntable is empty.");
      return;
    }
    const song = current.song && current.song.label;
    if (playing) {
      nowText.append("Now playing on ", h("strong", {}, current.title), song ? ` · ${song}` : "");
    } else {
      nowText.append(
        h("strong", {}, current.title),
        " is on the turntable.",
        current.song && current.song.uri ? " Press play if you want the song." : ""
      );
    }
  }

  // ── Spotify (muted until the visitor presses play) ───────────
  const spotify = { api: null, controller: null, pendingUri: null, loading: false, failed: false, lastUpdate: 0 };

  window.onSpotifyIframeApiReady = (api) => {
    spotify.api = api;
    if (spotify.pendingUri) createController(spotify.pendingUri);
  };

  function loadSpotifyScript() {
    if (spotify.loading) return;
    spotify.loading = true;
    const s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    s.onerror = () => {
      spotify.failed = true;
      spotifyWrap.append(h("p", { class: "spotify-note" }, "Spotify didn't load, but the record still spins."));
    };
    document.head.append(s);
  }

  function createController(uri) {
    spotify.pendingUri = null;
    const target = document.createElement("div");
    spotifyMount.replaceChildren(target);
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
    if (!uri) {
      spotifyWrap.hidden = true;
      if (spotify.controller) spotify.controller.pause();
      return;
    }
    spotifyWrap.hidden = false;
    if (spotify.controller) spotify.controller.loadUri(uri);
    else {
      spotify.pendingUri = uri;
      if (spotify.api) createController(uri);
      else loadSpotifyScript();
    }
  }

  function togglePlay() {
    if (!current) return;
    if (spotify.controller && !spotifyWrap.hidden) {
      const pressed = Date.now();
      spotify.controller.togglePlay();
      // If Spotify doesn't answer (blocked, offline), still spin the record.
      setTimeout(() => {
        if (spotify.lastUpdate < pressed) setPlaying(!playing);
      }, 1500);
    } else {
      setPlaying(!playing);
    }
  }

  playBtn.addEventListener("click", togglePlay);
  playBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      togglePlay();
    }
  });

  // ── sleeve ───────────────────────────────────────────────────
  function renderIntro() {
    front.replaceChildren(
      h(
        "div",
        { class: "intro" },
        h(
          "div",
          {},
          h("div", { class: "eyebrow" }, "Liner notes"),
          h("h1", {}, `Hi, I'm ${data.name.split(" ")[0]}.`),
          h("p", {}, data.intro)
        ),
        contactList()
      )
    );
    back.replaceChildren();
  }

  function contactList() {
    return h(
      "ul",
      { class: "links" },
      data.contact.map((c) =>
        h("li", {}, h("a", { href: c.href, target: c.href.startsWith("mailto:") ? null : "_blank", rel: "noopener" }, c.label))
      )
    );
  }

  function renderSleeve(album) {
    front.replaceChildren(withVars(cover(album), album));
    back.setAttribute("style", coverVars(album));

    const list = h("ol", { class: "tracks" });
    album.tracks.forEach((t, i) => {
      const notesId = `notes-${album.id}-${i}`;
      const notes = h(
        "div",
        { class: "notes", id: notesId, hidden: "" },
        h("p", {}, t.notes),
        t.links && t.links.length
          ? h(
              "ul",
              { class: "links" },
              t.links.map((l) => h("li", {}, h("a", { href: l.href, target: "_blank", rel: "noopener" }, `${l.label} ↗`)))
            )
          : null
      );
      const btn = h(
        "button",
        {
          class: "track",
          type: "button",
          "aria-expanded": "false",
          "aria-controls": notesId,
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

    back.replaceChildren(
      h(
        "div",
        { class: "back-head" },
        h("div", { class: "eyebrow" }, `Side A · ${album.years}`),
        h("h2", {}, album.title),
        album.blurb ? h("p", {}, album.blurb) : null
      ),
      list,
      h(
        "div",
        { class: "back-foot" },
        h("button", { class: "flip-btn", type: "button", onclick: () => card.classList.remove("flipped") }, "↺ See the cover"),
        h("span", {}, `${album.tracks.length} tracks`)
      )
    );
    front.querySelector(".cover").addEventListener("click", () => card.classList.add("flipped"));
    front.querySelector(".cover").style.cursor = "pointer";
  }

  // ── load / unload a record ───────────────────────────────────
  function loadAlbum(id) {
    const album = data.albums.find((a) => a.id === id);
    if (!album) return;
    if (current && current.id === id) {
      card.classList.add("flipped");
      return;
    }
    const hadRecord = !!current;
    current = album;
    setPlaying(false);

    const placeOnPlatter = () => {
      setLabel(album);
      tt.classList.remove("is-empty");
      drop.classList.remove("leaving", "dropping");
      void drop.getBoundingClientRect(); // restart the animation
      drop.classList.add("dropping");
    };
    if (hadRecord) {
      drop.classList.remove("dropping");
      drop.classList.add("leaving");
      setTimeout(placeOnPlatter, 280);
    } else placeOnPlatter();

    document.querySelectorAll(".record-btn").forEach((b) => b.classList.toggle("is-out", b.dataset.id === id));
    document.querySelectorAll(".menu button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.id === id)));

    // show the cover, then flip to the tracklist
    clearTimeout(flipTimer);
    card.classList.remove("flipped");
    renderSleeve(album);
    flipTimer = setTimeout(() => card.classList.add("flipped"), hadRecord ? 650 : 750);

    cueSong(album);
    renderNow();
    history.replaceState(null, "", `#${id}`);
  }

  function unload() {
    if (!current) return;
    current = null;
    setPlaying(false);
    if (spotify.controller) spotify.controller.pause();
    spotifyWrap.hidden = true;
    tt.classList.add("is-empty");
    drop.classList.remove("dropping", "leaving");
    clearTimeout(flipTimer);
    card.classList.remove("flipped");
    document.querySelectorAll(".record-btn").forEach((b) => b.classList.remove("is-out"));
    document.querySelectorAll(".menu button").forEach((b) => b.setAttribute("aria-current", "false"));
    renderIntro();
    renderNow();
    history.replaceState(null, "", location.pathname);
  }

  $("#home").addEventListener("click", unload);

  // ── crate + menu ─────────────────────────────────────────────
  const crate = $("#crate");
  const menu = $("#menu");
  data.albums.forEach((album) => {
    const btn = h(
      "button",
      { class: "record-btn", type: "button", "data-id": album.id, "aria-label": `Put the ${album.title} record on` },
      withVars(cover(album), album)
    );
    crate.append(btn);
    enableDrag(btn, album);

    menu.append(
      h("button", { type: "button", "data-id": album.id, "aria-current": "false", onclick: () => loadAlbum(album.id) }, album.title)
    );
  });

  $("#footer").append(contactList());

  // ── drag a record onto the turntable (mouse/pen; touch just taps) ─
  function enableDrag(btn, album) {
    let start = null;
    let ghost = null;
    let suppressClick = false;

    const overPlatter = (x, y) => {
      const r = $("#platter").getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      return Math.hypot(x - cx, y - cy) < r.width / 2 + 30;
    };

    btn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      btn.setPointerCapture(e.pointerId);
    });

    btn.addEventListener("pointermove", (e) => {
      if (!start) return;
      if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
        ghost = h("div", { class: "ghost" });
        ghost.style.setProperty("--label", album.colors.label);
        document.body.append(ghost);
        btn.classList.add("is-dragging");
        document.body.style.cursor = "grabbing";
      }
      if (ghost) {
        ghost.style.left = `${e.clientX}px`;
        ghost.style.top = `${e.clientY}px`;
        tt.classList.toggle("is-target", overPlatter(e.clientX, e.clientY));
      }
    });

    const end = (e) => {
      if (!start) return;
      if (ghost) {
        suppressClick = true;
        if (e.type === "pointerup" && overPlatter(e.clientX, e.clientY)) loadAlbum(album.id);
        ghost.remove();
        ghost = null;
        btn.classList.remove("is-dragging");
        tt.classList.remove("is-target");
        document.body.style.cursor = "";
      }
      start = null;
    };
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointercancel", end);

    btn.addEventListener("click", () => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      loadAlbum(album.id);
    });
  }

  // hint text for touch screens
  if (window.matchMedia("(hover: none)").matches) {
    $("#hint").textContent = "Tap a record to put it on.";
  }

  // ── start ────────────────────────────────────────────────────
  renderIntro();
  renderNow();
  const fromHash = location.hash.slice(1);
  if (fromHash) loadAlbum(fromHash);
})();
