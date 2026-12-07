# DriveX Brand Guidelines — "Harbour Signal"

## The idea

DriveX is Nova Scotia's custom software builder for businesses that run on spreadsheets, whiteboards and phone calls. We come see how you work, then build the app that fits it.

- **Primary tagline:** Built to run. Built right here.
- **Secondary line:** Software that fits the job.
- **The mark:** a crossroads where one route pushes through as an arrow. It stands for dispatch, routing and getting the job moving. The red route is the work; the light arrow is DriveX carrying it forward.

## Voice

Plain East Coast. Direct, warm, no jargon, a little dry humour.

| Say | Don't say |
|---|---|
| your dispatch board | operational workflow optimization |
| we'll come see how you work | discovery engagement |
| it handles the busywork | AI-powered automation platform |
| built in Halifax | world-class, cutting-edge, revolutionary |

AI stays in the background. Mention it only when a client asks how something works.

## Logo

| File | Use |
|---|---|
| `drivex-lockup.svg` | Default: website header, documents, proposals |
| `drivex-lockup-on-dark.svg` | On navy or charcoal backgrounds |
| `drivex-mark.svg` | App icon, avatar, social profile, small spaces |
| `drivex-mark-reversed.svg` | Mark on navy backgrounds |
| `drivex-glyph*.svg` | Mark without the tile: stamps, watermarks, patterns, one-colour print |
| `drivex-wordmark*.svg` | Wordmark only, where the mark already appears nearby |

The *lockup* and *wordmark* SVGs use live text and need Fraunces loaded. For `<img>`, email, print or Canva, use the outlined versions from `scripts/outline_wordmark.py`.

**Clear space:** keep empty space around the logo at least ¼ of the mark's height on every side.
**Minimum size:** lockup 24px tall on screen (12mm in print); mark 16px (use `icons/favicon.svg` below 32px, since its routes are thicker).

**Don't:**

- recolour the mark outside the versions provided, or swap which route is red
- add a shadow, gradient, outline or glow
- stretch, rotate or re-space the wordmark
- put the light lockup on photos or busy backgrounds (use a solid navy or cream panel)
- set "DRIVEX" in capitals or "drivex" in lowercase. The name is always **DriveX**

## Colour

Rough balance: **60%** cream or white, **30%** navy, **10%** lobster red.

| Token | Hex | Use |
|---|---|---|
| Harbour Navy | `#1B2E45` | Headlines, nav bars, logo tile, dark panels |
| Lobster | `#C8452D` | Primary buttons and key highlights. Accent only, never large areas |
| Lobster 600 | `#A83A24` | Red **text** on cream or white (5.7:1) |
| Lobster 300 | `#F0A08C` | Red **text** on navy (6.6:1) |
| Coral | `#D9533A` | The X and red route on dark backgrounds only |
| Sailcloth | `#F6F1E7` | Page background |
| Sand | `#E2D9C6` | Borders and dividers |
| Charcoal | `#161616` | Body text |
| Slate | `#4A5560` | Secondary text |
| Success / Warning / Danger | `#2F7D4F` / `#B7791F` / `#B3261E` | App status only, never decoration |

**Contrast rules (WCAG AA):**

- White text on Lobster buttons: OK (4.8:1).
- Lobster `#C8452D` as small text on cream: **not OK** (4.3:1). Use Lobster 600 instead.
- Keep Danger red and the brand Lobster visually apart in apps: errors always get an icon and a message, never colour alone.

## Typography

| Role | Font | Settings |
|---|---|---|
| Wordmark, headlines | **Fraunces** | 600 weight, optical size 144, tracking −0.02em |
| Body, UI, buttons | **Archivo** | 400 body, 500 UI, 600 buttons and labels |
| Code, IDs, work-order numbers | system monospace | — |

Both fonts are free on Google Fonts (open licence).

Scale: Display 48–72 · H1 36–48 · H2 36 · H3 28 · H4 22 · Large 18 · Body 16 · Small 14 · Label 13 (capitals, +0.12em tracking).

- Headlines are sentence case: "Software that fits the job."
- Fraunces is for headings only, never for body text or inside app tables and forms.
- In apps (dashboards, forms) Archivo does nearly everything. Fraunces appears only on page titles.

## Shape and components

- Spacing in multiples of 4px.
- Corner radius: 4px for tags and inputs, 10px for cards, 20px for large panels. Marketing call-to-action buttons can use the full pill shape; app buttons use 6–10px.
- Buttons: primary = Lobster fill with white text; secondary = navy outline; ghost = text in Lobster 600.
- Focus ring: 2px Lobster with a 2px offset. It must always be visible.
- Cards: white on cream, 1px Sand border, soft shadow (`--dx-shadow-card`).
- Icons: simple line icons with a 1.5–2px stroke (e.g. Lucide). No emoji.

## Photos and imagery

Use real photos of real Nova Scotia businesses, real screens and real people on site. No stock photos of people pointing at laptops, no glowing "AI" graphics. Where there's no photo, use a flat navy or cream panel with the glyph as a watermark.

## Client apps

Client apps carry the **client's** brand. DriveX appears only as a small "Built by DriveX" credit in the footer (`<BuiltByDriveX />`), and on the sign-in screen if the client agrees.

## Retired

The orange double-chevron logo (`#E8500A`) and the tagline "Priced to grow" are retired. Replace them wherever they appear.

## DriveX website rules

- Client apps are described on drivexcanada.com without naming the client unless the client has agreed. Currently cleared to name: VETS Canada, Squeeze-In (our own product).
- Some apps are kept off the site entirely at the owner's request.
