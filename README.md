# Tunahan Akargül | Portfolio

Personal site at [www.tunahanakargul.site](https://www.tunahanakargul.site): home, about, blog and contact, in English and Turkish.
My games and websites live on the hub, [tunaworks.site](https://tunaworks.site).

Vue 3 + Vue Router + Vite + TypeScript. No UI library; fonts are self-hosted.

## Pages and languages

Every page exists twice: `/about/` and `/tr/about/`. Texts live in `src/locales/en.json` and `tr.json`, page titles and
descriptions in `src/seo.json`, and the blog posts in `src/data/posts/<slug>.<lang>.json` (a list of simple content blocks).

## Add a blog post

1. Add it to `src/data/posts.ts` (title, excerpt, tags in both languages).
2. Create `<slug>.en.json` and `<slug>.tr.json` in `src/data/posts/`.
3. Add the route key in `src/router.ts` and the titles in `src/seo.json`.

## Contact form

The site is static, so the form posts to a small Cloudflare Worker in `worker/` that forwards each message to a Slack
channel. There is no database: Slack is the inbox.

```
form (src/components/ContactForm.vue) -> Worker (worker/src/index.ts) -> Slack incoming webhook
```

The Worker checks the origin, validates the fields, verifies the Cloudflare Turnstile token, limits each IP to 10 messages
an hour and everyone to 30 a day (both counters live in a KV namespace), then posts to Slack. A filled-in hidden field
(honeypot) gets a fake success and nothing is sent.

**Secrets** are stored on the Worker and never committed: `SLACK_WEBHOOK` and `TURNSTILE_SECRET`.
Set or replace one by copying the value, then running `pbpaste | tr -d ' \n\r' | npx wrangler secret put <NAME>` in `worker/`
(this keeps the value out of the terminal and your shell history).

**Public values** are set in `.github/workflows/deploy.yml` for the site build: `VITE_CONTACT_API` (the Worker URL) and
`VITE_TURNSTILE_SITE_KEY`. Allowed sites are listed in `worker/wrangler.jsonc` (`ALLOWED_ORIGINS`).

```
cd worker
npm install
npm test            # unit tests, no network needed
npm run typecheck
npm run deploy      # publish the Worker to Cloudflare
npx wrangler tail   # live logs (errors only; message text is never logged)
```

To try the form locally, put `VITE_CONTACT_API` (and optionally `VITE_TURNSTILE_SITE_KEY`) in `.env.local` and restart
`npm run dev`; `http://localhost:5173` must be added to `ALLOWED_ORIGINS` (then redeploy) and `localhost` to the Turnstile widget's hostnames. Both are removed in production so a bot on someone's own machine can't use them; take them out again afterwards. With no
`VITE_CONTACT_API`, `npm run dev` uses a fake sender (a message containing "fail" shows the error state).

## Checks and build

```
npm run lint
npm run format:check
npm run build   # type check, build, then static pages + sitemap for every route (scripts/postbuild.mjs)
```

GitHub Actions runs these and deploys `dist/` to GitHub Pages on every push to `main`.
Old `#/...` links are redirected by a small script in `index.html`.
