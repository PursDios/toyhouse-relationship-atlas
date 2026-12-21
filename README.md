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
npm run test:private # Unlock, lock and refresh with temporary synthetic data
npm run build       # Production build into ./dist (uses relative ./ paths)
npm run preview     # Preview the built site locally
```

## After dark

The padlock opens a private layer. Enter the shared passphrase to see the deep red heart, private index, crimson lines, crescent symbols and extra dossier entries. The **Private** footer button toggles all private connections on the map independently of the public categories. Dossiers retain the original relationship types. Use the moon menu to lock again or reload. Switching layers resets the map view and filters.

### Edit private entries locally

Use Node 22.18 or newer and an interactive terminal. Keep your passphrase in a password manager.

1. Run `npm run private:open` and enter the current passphrase at the hidden prompt. This writes a readable draft outside the project at `~/.toyhouse-relationship-atlas/after-dark.json`. If the file already exists, edit that copy or move it aside before opening a fresh copy.
2. Edit the draft. Replace the sample entries with your own. Each relationship needs a unique `id`, existing `source` and `target` character IDs, a `type` from the public graph, a boolean `directed`, a `label` and a `description`. Optional fields are `hearts` (1–5) and `inferred` (boolean). The optional `lore` object maps character IDs to text. An empty layer is `{"relationships":[],"lore":{}}`.
3. Run `npm run private:seal` to validate and encrypt the draft. Use `npm run private:seal -- --rotate` instead to set a new passphrase as well. The draft remains readable on your machine. Keep it out of Git, shared drives and public backups.
4. Run `npm run private:preview` and open `dist/after-dark.html` to test it locally. For future content updates, commit only the encrypted `src/data/afterDark.json` and push when ready. Pages needs no key, server or paid service.

### Privacy limits

Anyone can download the encrypted data and try passphrases offline. Use a unique, randomly generated passphrase of at least 16 characters. Each save uses a fresh salt, PBKDF2-SHA-256 (600,000 iterations), and AES-256-GCM with a fresh 96-bit IV. The app decrypts in memory. Anyone with the passphrase can read or copy the content. Only type it into a trusted build.

The feature itself is visible. Everything in the public graph and earlier public commits stays public. Changing a passphrase does not revoke access to old ciphertext. There is no password reset or recovery service.

## Publish for free on GitHub Pages (3 steps)

1. Push this folder to a public GitHub repository (with `main` as the default branch).
2. In your repo on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.

GitHub Actions (`.github/workflows/deploy.yml`) will validate `src/data/graphData.json`, type-check, build, and publish your site automatically at `https://<your-username>.github.io/<repo-name>/` every time you push to `main`.

> Because `vite.config.ts` sets `base: './'`, the app works on any repo name or custom domain without editing any config.

## Updating characters & relationships

Edit [`src/data/graphData.json`](./src/data/graphData.json) directly (locally or right in GitHub's web editor), run `npm run validate` to confirm all IDs and relationship references are intact, and push to `main`. GitHub Actions will validate, build, and republish automatically.
