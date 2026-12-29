# DriveX website

The DriveX company site: who we are, the apps we've built, and how to reach us.
Plain HTML and CSS with a zero-dependency Node server. No build step.

```
public/          the site (index.html, styles.css, fonts, icons, logos, og.png)
brand/           DriveX "Harbour Signal" brand kit: guide, logos, icons, tokens
server.js        static server for Railway or any Node host
railway.json     Railway start command and health check
```

## Restaurant demo

`public/demo/restaurant/` is a working demo of our pickup ordering app at `/demo/restaurant/`. `customer.html` and
`restaurant.html` are the real app's screens. `demo.js` stands in for its server, in the visitor's browser: no texts are
sent, nothing is stored, and reloading starts over. The restaurant, menu and phone numbers are made up. Keep real
clients' names, menus and logos out of it. After changing its files, raise the `?v=` numbers where they are loaded.

## Run it locally

```bash
npm start        # http://localhost:3000
```

Needs Node.js 18 or newer. There is nothing to install.

## Deploy on Railway

1. New project, then **Deploy from GitHub repo**, and pick this repository.
2. `railway.json` already sets the start command (`node server.js`) and health check (`/health`).
3. Under **Networking**, generate a domain or add your own (e.g. `drivexcanada.com`).

Because `public/` is plain static files, it can also be hosted on GitHub Pages,
Netlify or Cloudflare Pages by pointing them at the `public` folder.

## Editing

- **Projects** are the `<article class="project">` blocks in `public/index.html`.
  Copy one to add a project.
- **Colours and fonts** are the `--dx-*` variables at the top of `public/styles.css`, copied from
  `brand/tokens/tokens.css`. Follow `brand/BRAND.md` (60% cream/white, 30% navy, 10% lobster red).
- **Fonts** (Fraunces and Archivo, SIL Open Font License) are served from `public/fonts/`, so the
  site makes no requests to Google.
- **Share image** is `public/og.png` (1200×630).
- **Screenshots**, if you add any, go in `public/img/`. Keep them under ~200 KB.

## Licence

Copyright © 2026 DriveX. All rights reserved. See [LICENSE](LICENSE). Fonts in `public/fonts/` are under the SIL Open Font License.
