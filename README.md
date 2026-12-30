<div align="center">

# 🎞️ Gren

**Shoot tonight. See it tomorrow. One disposable film camera for the whole party.**

<sub>🇹🇷 Bütün parti için tek film kamerası. Arkadaşların kodu okutup çeker, rulo seçtiğin saatte herkese birlikte açılır.</sub>

<p>
<a href="https://grencamera.com"><img src="https://img.shields.io/badge/LIVE-grencamera.com-F2C94C?style=for-the-badge" alt="Live site" /></a>
<img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" />
<img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
<img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7" />
<img src="https://img.shields.io/badge/Three.js-0.188-000000?style=for-the-badge&logo=three.js&logoColor=white" alt="Three.js 0.188" />
<img src="https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase Postgres" />
</p>

<img src="docs/screenshots/home.jpg" width="100%" alt="Gren home page" />

</div>

## What it is
The host opens a roll and shares a link or QR code. Guests join in the browser, with no app and no sign-up, and get a limited number of shots. Nobody sees the photos until the hour the host picked. Then the roll opens for everyone at once.

**Try it:** [grencamera.com](https://grencamera.com) · [open the sample roll](https://grencamera.com/example) · [Türkçe](https://grencamera.com/tr)

## Screens
<table><tr>
<td align="center" width="20%"><img src="docs/screenshots/mobile-home.jpg" width="100%" alt="Home" /><br /><sub><b>Home</b></sub></td>
<td align="center" width="20%"><img src="docs/screenshots/films.jpg" width="100%" alt="Six films" /><br /><sub><b>Six films</b></sub></td>
<td align="center" width="20%"><img src="docs/screenshots/reveal.jpg" width="100%" alt="The roll opens" /><br /><sub><b>The roll opens</b></sub></td>
<td align="center" width="20%"><img src="docs/screenshots/roll.jpg" width="100%" alt="The night" /><br /><sub><b>The night</b></sub></td>
<td align="center" width="20%"><img src="docs/screenshots/gallery.jpg" width="100%" alt="Timeline" /><br /><sub><b>Timeline</b></sub></td>
</tr></table>

## Highlights
- **End-to-end encrypted.** Photos are encrypted with AES-GCM in the browser. The key lives after the `#` in the link, which browsers never send, so the server cannot open them.
- **A 3D camera that stays smooth.** Three.js renders in a Web Worker on an `OffscreenCanvas`. Browsers without 3D get an identical still image.
- **Film develops on screen.** Frames come out of the camera as negatives and turn to colour one by one.
- **Six film looks** or none, photo missions, story cards, recap video, print page and full download.
- **Opening reminder** through Web Push, or a calendar entry.
- **Photos do not stay forever.** Rolls are deleted 90 days after they open.
- English and Turkish, light and dark, reduced motion supported.

## Run it
```bash
npm install
npm run dev
```
No accounts or keys needed: local data goes to `data/`. To run the tests:
```bash
npm run build && npm test
```
Production setup (Supabase, Vercel, domain) is in [docs/KURULUM.md](docs/KURULUM.md), in Turkish. The variables are listed in [.env.example](.env.example).

## Layout
| Path | What |
|---|---|
| `app/` | Pages and API routes |
| `components/` | Interface, including the home page story (`Tale`) and the roll opening (`Opening`) |
| `lib/cam3d.ts`, `lib/cam.worker.ts` | The 3D camera |
| `lib/crypto.ts` | Encryption |
| `lib/server/` | Data layer: Supabase online, PGlite locally |
| `brand/` | Scripts that draw the pictures and social images |
| `tests/` | API, password and database rule tests |
