# Portfolio: the record player

Four records, four sides of me: Educator, Student, Writer, Software Engineer.
Pick a record (click it or drag it onto the turntable), and the sleeve flips over to show the tracklist.
Nothing plays until the visitor presses play.

Plain HTML, CSS and JavaScript. No build step, no backend.

## Files

| File | What it is |
|---|---|
| `content.js` | **Everything you edit**: name, intro, contact links, the four albums, their songs and tracks |
| `index.html` | Page structure and the turntable drawing (SVG) |
| `style.css` | Look and layout (desktop, tablet, phone) |
| `app.js` | Behaviour: loading records, flipping the sleeve, dragging, Spotify sync |

## Editing content

Open `content.js`. Replace anything in `[square brackets]`.

- **Songs:** in Spotify, Share → Copy Song Link. From `https://open.spotify.com/track/ABC123?si=…`
  take `ABC123` and set `uri: "spotify:track:ABC123"`. The four songs there now are placeholders.
- **Tracks:** each album's `tracks` list is its tracklist. `meta` is the small text on the right
  (dates, role). `links` are optional.
- **Colours:** `colors.bg` is the cover background, `fg` the cover text, `accent` the pattern,
  `label` the colour of the record's centre label.
- **Patterns:** `dots`, `plaid`, `lines` or `grid`.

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
