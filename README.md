# noahfinkelstein.com

My personal site: a pixel-art view over Providence that keeps real time, with my work, projects and writing below it.

Next.js 15, React 19, TypeScript, CSS Modules. No UI, animation or canvas libraries.

## Editing the site

Go to `/studio` and sign in. From there you can:

- write posts: articles, notes, photos and links, with drafts and scheduling. Drop or paste pictures anywhere. Markdown and `$math$` work, and a YouTube, X or LinkedIn post link on its own line becomes the real thing.
- show posts from X, LinkedIn and Instagram on the home page, in the **Social posts** tab (see below)
- edit the bio, photos, experience, projects, research, classes, tools, books and films, and swap in a new resume PDF.

Changes are live as soon as you publish, with no redeploy. While you’re signed in, every section of the home page shows an **Edit** link that opens the right tab.

### Setting it up once

1. In the Vercel project, open **Storage**, create a **Blob** store with **private** access and connect it.
2. In **Settings, Environment Variables**, add `STUDIO_PASSWORD` (at least 12 characters). Changing it signs every device out.
3. Redeploy.

### Keeping social posts up to date

- **X** can update itself. Create an app at [developer.x.com](https://developer.x.com), copy its bearer token into `X_BEARER_TOKEN` in Vercel and redeploy. The site then asks for the newest five posts twice a day (`src/lib/autox.ts`). X charges a small amount per post read, so set a spending limit there. Turn it off with a tick box in the studio.
- **LinkedIn and Instagram** don't let personal sites read posts this way. Drag **Add to my site** from the Social posts tab to your bookmarks bar, open a post, select its words and click the bookmark. It opens the studio with the post filled in.

A GitHub link on a project stays hidden while its repository is private and appears within an hour of it becoming public.

`content/site.json` is the starting content. Once you publish an edit in the studio, the saved copy in Blob is used instead, so later edits belong in the studio.

## The scene

`src/scene/` draws the hero pixel by pixel, with no image files.

- `sky.ts` works out where the sun, moon and bright stars are over Providence.
- `render.ts` draws Providence, Boston, Brown's gates and the robot. `prepare()` runs when the time changes and `frame()` runs for each animation frame.
- `room.ts` draws my room, on the blog page. The window shows the real sky and the monitor shows the site.

The page is light while the sun is up in Providence and dark once it sets (`src/lib/clock.ts`). Trees, grass and weather follow the season.

## Other moving parts

- `src/components/chess.worker.ts` is the chess engine: alpha-beta with a transposition table, in a web worker. The rating slider sets how far it looks ahead, how roughly it judges and how often it slips. `chess.js` enforces the rules on the page.
- `src/lib/commits.ts` reads my public GitHub calendar every six hours for the skyline, with a saved copy in `content/commits.json` if that fails.
- `src/components/Me.tsx` is the portrait at the chess board: two real photos in `public/images/me`, cut out and jointed at the neck. It moves whole pieces of the photos and never redraws the face.
- `src/components/Backdrop.tsx` draws the sky, balloons and the train behind the page. The train’s position is how far you’ve scrolled.
- `src/components/Research.tsx` sets a project out like a paper when **Show under Research** is ticked.
- `src/lib/icons.ts` finds a logo for a tool by its name, so new tools added in the studio get one too.

## Running it

```bash
npm install
STUDIO_PASSWORD=anything-12-chars npm run dev
```

In development, studio edits are saved to `.data/`, which git ignores.

Pushing to `main` deploys to production. Other branches get a preview.
