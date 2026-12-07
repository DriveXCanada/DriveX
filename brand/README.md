# DriveX Brand Kit — "Harbour Signal"

Everything needed to apply the DriveX brand in code. Read `BRAND.md` for the rules and `HANDOFF_PROMPT.md` for the step-by-step instructions to give a coding agent.

```
drivex-brand-kit/
├── BRAND.md                  guidelines: voice, logo, colour, type, do/don't
├── HANDOFF_PROMPT.md         paste into Claude Code / Cursor to implement
├── logo/
│   ├── svg/                  mark, glyph, wordmark, lockup (light + dark + mono)
│   └── png/                  mark + glyph at 64–1024px
├── icons/                    favicon.ico, favicon.svg, apple-touch-icon, PWA icons, site.webmanifest
├── tokens/
│   ├── tokens.css            CSS variables (palette, semantic roles, type scale, radius)
│   ├── tailwind-v4-theme.css Tailwind v4 @theme
│   ├── tailwind.preset.cjs   Tailwind v3 preset
│   └── tokens.json           same values, for anything else
├── components/
│   └── DriveXLogo.tsx        <DriveXMark/>, <DriveXWordmark/>, <DriveXLogo/>, <BuiltByDriveX/>
└── scripts/
    └── outline_wordmark.py   makes font-free wordmark/lockup SVGs (needs `pip install fonttools`)
```

## Quick start (Next.js App Router)

```tsx
// app/layout.tsx
import { Fraunces, Archivo } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], axes: ['opsz'], variable: '--font-fraunces', display: 'swap' });
const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', display: 'swap' });

export const metadata = {
  title: 'DriveX — Built to run. Built right here.',
  description: 'Custom operations software for Nova Scotia businesses: dispatch, tracking, inventory.',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icons/favicon.svg', type: 'image/svg+xml' }],
    apple: '/icons/apple-touch-icon.png',
  },
  manifest: '/icons/site.webmanifest',
};
export const viewport = { themeColor: '#1B2E45' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${fraunces.variable} ${archivo.variable}`}>
      <body className="bg-cream text-charcoal font-sans antialiased">{children}</body>
    </html>
  );
}
```

```css
/* app/globals.css (Tailwind v4) */
@import "tailwindcss";
@import "../brand/tailwind-v4-theme.css"; /* this pulls in tokens.css too */
```

```tsx
import { DriveXLogo } from '@/brand/DriveXLogo';
<DriveXLogo height={36} />                 // header on cream
<DriveXLogo height={36} tone="dark" />     // header on navy
```

## Notes

- The wordmark is live text in Fraunces 600 at optical size 144, so `next/font` must load Fraunces with `axes: ['opsz']`.
- `logo/svg/*lockup*` and `*wordmark*` need Fraunces available to display correctly. Run `python scripts/outline_wordmark.py` once (it downloads Fraunces from Google's font repository) to get font-free copies in `logo/svg/outlined/`.
- Fraunces and Archivo are free fonts under the SIL Open Font License.
