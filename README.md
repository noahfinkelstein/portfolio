# noahfinkelstein.com

My personal site: a pixel-art view over Providence that keeps real time, with my work, projects and writing below it.

Next.js 15, React 19, TypeScript, CSS Modules. No UI, animation or canvas libraries.

## Editing the site

Go to `/studio` and sign in. From there you can:

- write posts: articles, notes, photos and links, with drafts and scheduling. Drop or paste pictures anywhere. Markdown, `$math$` and YouTube links work.
- edit the bio, experience, projects, education and tools. The CV at `/cv` updates with them.

Changes are live as soon as you publish, with no redeploy.

### Setting it up once

1. In the Vercel project, open **Storage**, create a **Blob** store with **private** access and connect it.
2. In **Settings, Environment Variables**, add `STUDIO_PASSWORD` (at least 12 characters). Changing it signs every device out.
3. Redeploy.

`content/site.json` is the starting content. Once you publish an edit in the studio, the saved copy in Blob is used instead, so later edits belong in the studio.

## The scene

`src/scene/` draws the hero pixel by pixel, with no image files.

- `sky.ts` works out where the sun, moon and bright stars are over Providence.
- `render.ts` draws the city, the river, the hill and everyone on it. `prepare()` runs when the time changes and `frame()` runs for each animation frame.

The page is light while the sun is up in Providence and dark once it sets (`src/lib/clock.ts`). Trees, grass and weather follow the season.

## Running it

```bash
npm install
STUDIO_PASSWORD=anything-12-chars npm run dev
```

In development, studio edits are saved to `.data/`, which git ignores.

Pushing to `main` deploys to production. Other branches get a preview.
