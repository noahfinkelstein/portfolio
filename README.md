# noahfinkelstein.com

My personal site: a pixel-art view over Providence that keeps real time, with my work, projects and writing below it.

Next.js 15, React 19, TypeScript, CSS Modules. No UI, animation or canvas libraries.

## Editing the site

Go to `/studio` and sign in. From there you can:

- write posts: articles, notes, photos and links, with drafts and scheduling. Drop or paste pictures anywhere. Markdown and `$math$` work, and a YouTube, X or LinkedIn post link on its own line becomes the real thing.
- show posts from X and LinkedIn on the home page: paste the address in the **X and LinkedIn** tab (X fills in the words by itself)
- edit the bio, photos, experience, projects, classes, tools, books and films, and swap in a new resume PDF.

Changes are live as soon as you publish, with no redeploy.

### Setting it up once

1. In the Vercel project, open **Storage**, create a **Blob** store with **private** access and connect it.
2. In **Settings, Environment Variables**, add `STUDIO_PASSWORD` (at least 12 characters). Changing it signs every device out.
3. Redeploy.

`content/site.json` is the starting content. Once you publish an edit in the studio, the saved copy in Blob is used instead, so later edits belong in the studio.

## The scene

`src/scene/` draws the hero pixel by pixel, with no image files.

- `sky.ts` works out where the sun, moon and bright stars are over Providence.
- `render.ts` draws Providence, Boston, Brown's gates and the robot. `prepare()` runs when the time changes and `frame()` runs for each animation frame.
- `room.ts` draws my room. The window shows the real sky and the monitor shows the site.

The page is light while the sun is up in Providence and dark once it sets (`src/lib/clock.ts`). Trees, grass and weather follow the season.

## Other moving parts

- `src/components/chess.worker.ts` is the chess engine: alpha-beta with a transposition table, in a web worker. `chess.js` enforces the rules on the page.
- `src/lib/commits.ts` reads my public GitHub calendar every six hours for the skyline, with a saved copy in `content/commits.json` if that fails.
- `src/components/Toys.tsx` has the small animations for projects without a recording.
- `src/lib/icons.ts` finds a logo for a tool by its name, so new tools added in the studio get one too.

## Running it

```bash
npm install
STUDIO_PASSWORD=anything-12-chars npm run dev
```

In development, studio edits are saved to `.data/`, which git ignores.

Pushing to `main` deploys to production. Other branches get a preview.
