# DriveX website

The DriveX company site: who we are, the apps we've built, and how to reach us.
Plain HTML and CSS with a zero-dependency Node server. No build step.

```
public/          the site (index.html, styles.css, images, logos)
brand/           brand guide and logo files (see brand/BRAND.md)
server.js        static server for Railway or any Node host
railway.json     Railway start command and health check
```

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
- **Colours** are the CSS variables at the top of `public/styles.css`, matching `brand/BRAND.md`.
- **Screenshots** go in `public/img/`. Keep them under ~200 KB (JPEG, about 1400px wide).
