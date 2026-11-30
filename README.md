# [blog.benc.io](https://blog.benc.io/)

Posts live in `posts/<slug>.md` (frontmatter: `title`, `date`, `spoiler`) and are published at `/<slug>/`, with
the raw markdown at `/<slug>.md`. `build.js` renders them into `public/`; everything in `static/` is copied as-is.

- `npm install && npm run build` — build the site into `public/`
- `npm run dev` — build and serve locally
