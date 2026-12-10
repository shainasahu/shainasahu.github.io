# portfolio: the cosy room

A dark, cosy 3D room at night: a window, a desk, a lamp, a turntable and four records.
Scrolling swings the camera from the front of the room to straight above the desk.
Click a record and it lands on the turntable and its liner notes open. Nothing plays until the visitor presses play.

Built with [three.js](https://threejs.org) (loaded from a CDN), plain HTML/CSS/JS. Every object and texture is drawn in code:
no model files, no build step, no backend. All page text is lowercase.

## Files

| File | What it is |
|---|---|
| `content.js` | **Everything you edit**: name, contact links, the four albums, their songs and tracks |
| `app.js` | The 3D room, the scroll camera, record moves, Spotify sync |
| `style.css` | Text overlays, menu, liner-notes panel (desktop + phone) |
| `index.html` | Page shell |

## Editing content

Open `content.js`. Replace anything in `[square brackets]`.

- **Songs:** in Spotify, Share → Copy Song Link. From `https://open.spotify.com/track/ABC123?si=…`
  take `ABC123` and set `uri: "spotify:track:ABC123"`. The four songs there now are placeholders.
- **Tracks:** each album's `tracks` list is its tracklist. `meta` is the small text on the right
  (dates, role). `links` are optional.
- **Colours:** `colors.bg` is the cover background, `fg` the cover text, `accent` the pattern,
  `label` the colour of the record's centre label.
- **Patterns:** `dots`, `plaid`, `lines` or `grid`.
- **Menu label:** optional `menu` gives an album a shorter name in the menu.

## Preview on your computer

```bash
python3 -m http.server 5297 --directory ~/Desktop/claude-code/portfolio
```

Then open http://localhost:5297. Opening `index.html` by double-click mostly works too, but the
Spotify player needs the local server.

## Put it online with GitHub Pages (free)

1. On GitHub, create a **public** repo named exactly `<your-username>.github.io`.
2. Push this folder to it:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-username>.github.io.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
4. After a minute the site is live at `https://<your-username>.github.io`.

Every push to `main` updates the site.

## Ideas for later

- Real album art for the four covers (drawn or AI-generated) instead of the CSS patterns
- A "B-side" per record (fun facts, hobbies)
- Record crackle sound when the needle drops (muted until the visitor presses play)
