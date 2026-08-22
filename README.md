# SciML Daily

A mobile-first PWA that gamifies reading Scientific ML / Neural ODE / PINN / differentiable-programming papers from arXiv, ranked by Semantic Scholar citation count, with an offline daily-streak engine and offline PDF caching.

## 1. Setup

```bash
cd /home/mark/projects/myfolder/arxivapp
npm install
```

Drop three PNG icons into `public/icons/`:

- `icon-192.png` (192×192)
- `icon-512.png` (512×512)
- `icon-512-maskable.png` (512×512, with ~10% safe-area padding for maskable use)

Quickest way if you don't have a design tool handy — generate a placeholder set with ImageMagick:

```bash
sudo apt-get install -y imagemagick   # if not already installed
convert -size 512x512 xc:'#0a0a0a' -gravity center -pointsize 220 \
  -fill '#39ff88' -font DejaVu-Sans-Bold -annotate 0 'S' public/icons/icon-512.png
convert public/icons/icon-512.png -resize 192x192 public/icons/icon-192.png
convert -size 512x512 xc:'#0a0a0a' -gravity center -pointsize 180 \
  -fill '#39ff88' -font DejaVu-Sans-Bold -annotate 0 'S' public/icons/icon-512-maskable.png
```
Swap these for real branding whenever you like — the manifest already points at these three filenames.

## 2. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`. Note: `next-pwa` is disabled in dev mode (see `next.config.js`) so hot reload isn't fighting a service worker — you won't see offline behavior until you build+start.

To test the real PWA/offline behavior:

```bash
npm run build
npm run start
```

Then open `http://localhost:3000` in Chrome, open DevTools → Application → Service Workers to confirm it registered, and DevTools → Network → "Offline" to test the app shell + cached feed. To test PDF offline caching specifically: open a paper's Detail View while online (wait for the "✓ AVAILABLE OFFLINE" badge), then go offline and revisit the same `/paper/[id]` URL — the PDF should still render from the Cache API.

## 3. Test on your iPhone (before deploying)

Both your iPhone and your dev machine need to be on the same Wi-Fi network:

```bash
npm run build && npm run start -- -H 0.0.0.0
```

Find your machine's LAN IP (`ip addr` / `ifconfig`), then on your iPhone open Safari to `http://<your-lan-ip>:3000`. Note: Add to Home Screen's full PWA behavior (standalone mode, some service worker guarantees) is more reliable over HTTPS — for a real test, deploy to Vercel (step 4) and use that URL instead.

## 4. Deploy to Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

Or connect the GitHub repo at vercel.com/new and let it auto-detect Next.js — no config needed beyond what's already in this repo.

## 5. Add to iPhone Home Screen

1. Open the deployed Vercel URL in **Safari** on your iPhone (must be Safari, not Chrome — iOS PWA install only works there).
2. Tap the **Share** icon → **Add to Home Screen**.
3. Launch it from the home screen icon. It now runs `display: standalone` (no browser chrome), respects the notch via `viewport-fit=cover`, and pinch-zoom/overscroll-bounce are disabled.

## Architecture notes

- **Feed ranking pipeline** (`lib/arxiv.ts` → `lib/semanticScholar.ts` → `lib/papers.ts` → `app/api/feed/route.ts`): fetches the 50 most recent arXiv entries for the query, batches all arXiv IDs into Semantic Scholar's `/paper/batch` endpoint (100 IDs/request, chunked, degrades to `citationCount: 0` per-paper on individual failures rather than failing the whole feed), then sorts descending by citation count. Both upstream calls are revalidated every 3 hours (`revalidate`) and additionally covered by `next-pwa`'s `NetworkFirst` runtime caching so the feed is available offline after first load.
- **Streak engine** (`lib/store.ts`): Zustand + `persist` middleware backed by `localStorage`. Streak math runs entirely client-side against local-midnight date keys, with a `>48h since last completion → reset to 0` rule checked both on every `markAsRead` and on every page mount (`checkStreakValidity`), so a streak breaks even if you never reopen the app to "notice."
- **Offline PDF caching** (`lib/pdfCache.ts`): a dedicated Cache API store (separate from the generic PWA app-shell cache) that's triggered proactively when `PaperDetailPage`/`PdfViewer` mounts. It exposes a `checking → downloading → done/error` status the UI surfaces as a badge, and serves the cached PDF back out as a `blob:` URL for a fully offline `<iframe>` render.
- **Aesthetic**: dark-only, monospace, terminal-green accent (`#39ff88`) on near-black, hard 1px borders instead of shadows/rounding — brutalist/engineering rather than "friendly app."

## Known limitations to be aware of

- arXiv's PDF host doesn't always send permissive CORS headers on `export.arxiv.org` vs `arxiv.org/pdf` mirrors; if you see `AVAILABLE OFFLINE` fail to appear, check DevTools console for a CORS error and consider proxying the PDF fetch through your own `/api/pdf/[id]` route (fetch server-side, stream back with `Access-Control-Allow-Origin: *`) if it becomes an issue on your network.
- Semantic Scholar's public API is rate-limited without an API key; if the feed shows a lot of `0 citations`, get a free key from https://www.semanticscholar.org/product/api and add an `x-api-key` header in `lib/semanticScholar.ts`.
