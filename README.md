# Synergy Productions website

A one-page site (Vite, React, TypeScript, Tailwind, Framer Motion). It has no backend:
the inquiry form opens WhatsApp with the message filled in, and the visitor presses send.

## Change the content
Open **`src/config/site.ts`**. It holds the wording, the WhatsApp number, the photos,
the services, rental categories, event types, guest ranges, past work and the wedding gallery.

- **Change the number:** edit `whatsappNumber` (digits only, with country code, for example `17735512807`) and `whatsappDisplay` (how visitors see it).
- **Swap a photo:** put the file in `public/photos/`, set `src` to `/photos/your-file.jpg`, remove `small` (or point it to a 640px-wide copy), and update `alt`. Keep files under about 150 KB.
- **Keep these ids:** `rental` and `not-sure` in `serviceOptions` control how the form behaves.
- **Icons:** the names you can use are listed in `src/components/icons.tsx`.

Two things live elsewhere:
- The line labels in the WhatsApp message (`Name:`, `Guests:` and so on) are in `src/lib/inquiry.ts`. If you change them, update `tests/inquiry.test.ts` too.
- The link-preview image and icons come from `scripts/og.html`. After editing it (for example, a new tagline), run `.\scripts\make-images.ps1`.

## Run it on your computer
Install Node.js 22.18 or newer, then run `npm install` and `npm run dev`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Live preview while editing |
| `npm test` | Checks the form rules, the message and the WhatsApp link |
| `npm run build` | Makes the finished site in `dist\` |
| `npm run preview` | Shows the finished site |

## Deploy
**GitHub Pages (set up already):** every change pushed to the `main` branch is tested, built and
published by `.github/workflows/deploy.yml`. You can edit `src/config/site.ts` right on GitHub.
In the repository settings, Pages must use "GitHub Actions" as its source.

**Drag and drop:** set `url` in the config, run `npm run build`, then upload the `dist` folder
with [Netlify Drop](https://app.netlify.com/drop) or Cloudflare Pages "Direct Upload".

**From a Git repository** containing the contents of `website`:

| Host | Build command | Output folder |
| --- | --- | --- |
| Vercel | `npm run build` | `dist` |
| Netlify | `npm run build` (set in `netlify.toml`) | `dist` |
| Cloudflare Pages | `npm run build` | `dist` |

If a build uses an old Node.js version, set `NODE_VERSION` to `22` in the host's settings.

**Link previews** need a full web address. Set `url` in the config (or a `SITE_URL`
environment variable) and rebuild. After publishing, send the link to yourself on
WhatsApp to check the preview.

## How it is put together
```
website/
├─ index.html
├─ vite.config.ts          adds the title, description and share tags from the config
├─ public/                 favicons, share image, robots.txt, photos/
├─ scripts/                prerender.mjs (puts the page into the HTML), image maker
├─ src/
│  ├─ config/site.ts       all content
│  ├─ lib/inquiry.ts       form rules, WhatsApp message and link
│  ├─ state/               answers shared by the rental cards and the form
│  ├─ components/          one file per section, plus Wordmark and shared pieces
│  ├─ App.tsx              section order
│  └─ index.css            colors, fonts, buttons, equalizer
└─ tests/inquiry.test.ts
```

## Colors and contrast
Black, white, champagne gold `#B8A06A` and off-white `#F5F3EE`. Champagne gold is too faint
for small text on light backgrounds, so those labels use a deeper gold, `#7D693A`.
Animations are turned down for visitors who ask their device to reduce motion.

## Photo sources
The `hall-*` photos are from the [Ateres Ayala gallery](https://ateresayala.org/gallery/).
The other photos load from Unsplash.
