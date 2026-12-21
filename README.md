## Live Demo

- **Customer Ordering App:** https://diamond-fast-food.vercel.app/
- **Repository:** https://github.com/pothuteja/diamond-fast-food
# Diamond Fast Food

Mobile-first online food ordering web app for **Diamond Fast Food** (Main Road, Near Korutla Bus Stand), built on a zero-cost architecture: an **Angular** frontend hosted on **Vercel** paired with a **Google Apps Script** headless JSON API for live store status, contact configuration, and menu management.

## Features

- **3D Door Entrance** — Interactive double-door welcome screen shown once per browser session (`sessionStorage` key: `diamond_door_opened`).
- **Live Menu & Store Status** — Syncs real-time `OPEN` / `CLOSED` status, owner WhatsApp/SMS number, and menu items from Google Apps Script (`?mode=json`) with cache-busting timestamps and a manual **Refresh Status** button in the footer.
- **Dynamic Categories & Strict Veg Only Filter** — Category pills are generated from available items. The **Veg Only** toggle enforces `isVeg === true` and filters out non-veg keywords (`chicken`, `egg`, `omelette`, `omlette`, `mutton`, `fish`, `prawn`), automatically resetting to `All` if the selected category has no veg items.
- **Cart & Direct Checkout** — Managed through `CartService` with live price sync, quantity steppers, a floating bottom cart bar, delivery details validation, and one-tap itemized order dispatch via **WhatsApp** (`wa.me`) or **SMS** (`sms:`).
- **Order Acknowledgement & Menu Reset** — Detects returning customers via `document:visibilitychange`, displays a `"Welcome back"` banner reminding them that orders confirm once the owner replies `"Order Confirmed"`, and resets the cart, filters, checkout form, and scroll position back to the initial menu state.
- **Closed-Store Protection** — Disables ordering and displays clear status notices with solid `CLOSED` button states when the shop is closed.
- **Local Asset Resolution** — Automatically maps Veg and Chicken Manchuria dishes to local optimized assets (`public/images/veg.webp` and `public/images/chicken.jpeg.jpg`).
- **Responsive Mobile-First UI** — Single-column menu cards on mobile, 2-column grid on tablet/desktop (`>= 700px`), sticky bottom footer with a proportional side-by-side layout and centered **Back to Top** / copyright on small screens (`< 700px`), expanding to 3 columns on desktop (`>= 700px`).
- **Owner Control Panel (Private)** — Separate PIN-protected Google Apps Script web app (`OwnerPanel.html`) to toggle `OPEN` / `CLOSED`, update the WhatsApp/SMS number, and add, edit, or remove menu items, prices, categories, portions (`Standard`, `Single`, `Full`), Veg flags, and stock availability.

## Tech Stack

- **Frontend:** Angular (standalone components, Signals, `HttpClient`), TypeScript, CSS3
- **Backend API:** Google Apps Script (headless JSON endpoint)
- **Hosting:** Vercel

## Project Structure

```text
diamond-fast-food/
├── apps-script/                  # Local backup only (ignored by Git)
│   ├── Code.gs                   # Apps Script API & Owner PIN config
│   └── OwnerPanel.html           # Owner store control panel UI
├── public/
│   └── images/
│       ├── veg.webp              # Veg Manchuria image
│       └── chicken.jpeg.jpg      # Chicken Manchuria image
├── src/
│   ├── app/
│   │   ├── data/
│   │   │   └── menu.data.ts      # SHOP_CONFIG & MenuItem interface
│   │   ├── services/
│   │   │   └── cart.service.ts   # Signal-based cart state & price sync
│   │   ├── app.config.ts
│   │   ├── app.ts                # Live sync, veg filter, image resolver, checkout
│   │   ├── app.html
│   │   └── app.css
│   ├── index.html
│   └── styles.css
├── .gitignore
├── angular.json
└── README.md
```

> **Note:** `apps-script/`, `*.gs`, and `OwnerPanel.html` are listed in `.gitignore` so the owner's PIN and backend scripts are never pushed to GitHub or bundled by Angular/Vercel.

## Local Development

```bash
git clone [https://github.com/pothuteja/diamond-fast-food.git](https://github.com/pothuteja/diamond-fast-food.git)
cd diamond-fast-food
npm install
ng serve
```

Open `http://localhost:4200`.

### Connecting Your Own Backend

1. Create a Google Apps Script project containing your `Code.gs` and `OwnerPanel.html` (returning JSON with `status`, `phone`, and `menu` when called with `?mode=json`).
2. Deploy it as a Web App and copy the `/exec` URL.
3. Update `STATUS_URL` in `src/app/app.ts` to your deployed `/exec?mode=json` endpoint.
4. Keep local backups inside `apps-script/` at the project root (never inside `public/` or `src/`).

## Production Build & Deployment

```bash
ng build
```

Production files compile to `dist/diamond-fast-food/browser` (~`221.98 kB` raw / `60.93 kB` estimated transfer size for the initial bundle).

`angular.json` configures the `anyComponentStyle` budget (`12kB` warning / `16kB` error) to accommodate the single-component stylesheet footprint cleanly.

### Vercel Settings

When importing `pothuteja/diamond-fast-food` into Vercel:

- **Framework Preset:** `Angular`
- **Build Command:** `ng build`
- **Output Directory:** `dist/diamond-fast-food/browser`

## Owner Hand-Off Checklist

1. Set the real 4-digit PIN in `Code.gs` and deploy a **New version** in Google Apps Script.
2. Open the Owner Panel, save the store's real WhatsApp/SMS number (with country code, no `+` or spaces), verify menu items and prices, and set status to **Open**.
3. Open the Owner Panel URL on the owner's phone and tap **Add to Home Screen** for one-tap access.