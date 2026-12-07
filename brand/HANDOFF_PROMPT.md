# Handoff prompt — paste this into Claude Code (or Cursor)

---

I'm rebranding DriveX. The complete brand kit is in `drivex-brand-kit/` (attached or copied into the repo). Read `drivex-brand-kit/BRAND.md` and `drivex-brand-kit/README.md` fully before changing anything.

**Goal:** apply the new "Harbour Signal" brand to every DriveX-owned surface, and replace the old orange chevron branding (`#E8500A`, "Priced to grow") everywhere.

**Stack:** Next.js App Router, Tailwind CSS, Turborepo monorepo `drivex-platform`. Keep the existing conventions: no new UI libraries, no ORM changes, no changes to app logic or data.

### Steps

1. **Create a shared brand package** at `packages/brand/` in the monorepo:
   - copy in `tokens/` (all 4 files), `components/DriveXLogo.tsx`, `logo/` and `icons/`
   - export the components from `packages/brand/index.ts`
   - add the package to each app's dependencies and wire it up the way the monorepo's other internal packages are wired (check `package.json` workspaces and `tsconfig` paths first)
2. **Tailwind:** detect which Tailwind version each app uses.
   - v4 → import `tailwind-v4-theme.css` in `globals.css` after `@import "tailwindcss";`
   - v3 → add `tailwind.preset.cjs` to `presets` in `tailwind.config`
   - make sure Tailwind scans `packages/brand` for class names
3. **Fonts:** in each DriveX-branded app's root `layout.tsx`, load Fraunces (`axes: ['opsz']`, variable `--font-fraunces`) and Archivo (variable `--font-archivo`) with `next/font/google`, exactly as shown in README.md. Apply both variables on `<html>`.
4. **Icons and metadata:** copy `icons/*` into `public/icons/` and `favicon.ico` into `public/` (or `app/`). Set `metadata.icons`, `manifest` and `viewport.themeColor` as in README.md. Remove the old favicon and any old orange logo assets.
5. **Open Graph image:** create `app/opengraph-image.tsx` using `next/og` `ImageResponse`, 1200×630: navy background (`#1B2E45`), the crossroads mark (inline the SVG from `DriveXMark`) at left, "DriveX" in Fraunces 600 with a coral (`#D9533A`) X in cream (`#F6F1E7`), and the tagline "Built to run. Built right here." in Archivo below. Load the Fraunces and Archivo font files for `ImageResponse` from Google Fonts at build time.
6. **Replace old branding:** search the whole repo (case-insensitive) for `E8500A`, `e8500a`, `chevron`, `Priced to grow`, `DRIVEX`, and old logo file names. Replace them with the new components, tokens and copy. The name is always written **DriveX**.
7. **Apply the look to DriveX-owned pages** (marketing site, login and shell of the platform):
   - page background Sailcloth `bg-cream`, cards white with `border-sand rounded-card shadow-card`
   - headings `font-display` (Fraunces) in navy; body and UI in `font-sans` (Archivo)
   - primary buttons `bg-lobster text-white hover:bg-lobster-600`; red text on light backgrounds always uses `lobster-600`
   - visible focus ring: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lobster`
8. **Client apps (e.g. VETS Canada, Park N Fly):** do NOT reskin them in DriveX colours. Only add `<BuiltByDriveX />` to their footer if one isn't already there.
9. **Outlined logo files:** run `pip install fonttools && python packages/brand/scripts/outline_wordmark.py` (copy `scripts/` too) and commit the generated `logo/svg/outlined/` files.

### Acceptance checklist

- [ ] No `#E8500A` or old chevron assets remain anywhere in the repo
- [ ] Header shows `<DriveXLogo>`; the wordmark renders in Fraunces (not Georgia) once the page loads
- [ ] Favicon, Apple touch icon and PWA icons show the new navy crossroads mark
- [ ] OG image renders at `/opengraph-image`
- [ ] All text meets WCAG AA contrast (no `text-lobster` on cream for small text; use `text-lobster-600`)
- [ ] Keyboard focus is visible on every interactive element
- [ ] `turbo build` and type-check pass for all apps
- [ ] No changes to app logic, database queries or auth

Show me the list of files you changed and screenshots (or a local URL) of the marketing home page header, a button set, and the login screen when you're done.

---

**If the DriveXCanada.com site is on Squarespace instead:** add the Google Fonts `<link>` for Fraunces and Archivo plus the contents of `tokens/tokens.css` in Squarespace's site-wide Code Injection header, upload `drivex-lockup.svg` (outlined version) as the logo and `icons/favicon.ico` as the browser icon, and style headings with `font-family: var(--dx-font-display)`.
