# bamitzevil × SleepiiRosiie — Character Relationship Atlas

An interactive, zero-cost static web app that maps the characters, shared *Lumina* world, universes, and relationships from [bamitzevil](https://toyhou.se/bamitzevil/characters) and [SleepiiRosiie](https://toyhou.se/SleepiiRosiie/characters) on Toyhou.se.

- **94 owned characters** (**31** `bamitzevil` + **63** `SleepiiRosiie`) across the shared **Lumina** districts (*The Ashworths*, *Ruwood*, *Uni District*, *Highstreet*, *Lumina*, *Tidecrest*, *Mamoor*) plus *BirdCage*, *Comba Corporation*, *Minecraft (Windsors)*, *Fantasy World*, *Dungeons & Dragons*, *Plushii Pile*, and *Unsorted / Misc* (including `Misc — idk`, excluding *Art Summary's* and *For Sale*).
- **5 lore-mentioned / external characters** (toggleable right in the app).
- **80+ mapped relationships** including cross-creator ties, curved obstacle-dodging Bezier edges, staggered dual-perspective labels, degree-scaled character circles, heart meters, and profile lore pulled from Toyhou.se.
- **No backend, no database, no cost** — runs 100% client-side and deploys automatically to GitHub Pages via GitHub Actions.

## Local development

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run validate    # Verifies character IDs, unique slugs, creator counts, and relationship references
npm run typecheck   # TypeScript strict check
npm test            # Unit tests
npx playwright install chromium --only-shell  # Once for the browser tests
npm run test:camera # Camera and dossier interactions in headless Chromium
npm run build       # Production build into ./dist (uses relative ./ paths)
npm run preview     # Preview the built site locally
```

## Publish for free on GitHub Pages (3 steps)

1. Push this folder to a public GitHub repository (with `main` as the default branch).
2. In your repo on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.

GitHub Actions (`.github/workflows/deploy.yml`) will validate `src/data/graphData.json`, type-check, build, and publish your site automatically at `https://<your-username>.github.io/<repo-name>/` every time you push to `main`.

> Because `vite.config.ts` sets `base: './'`, the app works on any repo name or custom domain without editing any config.

## Updating characters & relationships

Edit [`src/data/graphData.json`](./src/data/graphData.json) directly (locally or right in GitHub's web editor), run `npm run validate` to confirm all IDs and relationship references are intact, and push to `main`. GitHub Actions will validate, build, and republish automatically.
