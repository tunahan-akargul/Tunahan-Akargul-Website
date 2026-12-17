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

## Checks and build

```
npm run lint
npm run format:check
npm run build   # type check, build, then static pages + sitemap for every route (scripts/postbuild.mjs)
```

GitHub Actions runs these and deploys `dist/` to GitHub Pages on every push to `main`.
Old `#/...` links are redirected by a small script in `index.html`.
