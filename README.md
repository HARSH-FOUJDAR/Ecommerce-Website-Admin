# VYOMA Admin

Admin panel for the VYOMA store, built with React (Vite). It is a frontend-only demo: all data lives in the browser.

## Run

```bash
npm install
npm run dev        # http://localhost:5174
npm run build      # production build in dist/
```

Open `/login/admin` and sign in with the demo account `admin@admin.com` / `12345678` (the copy button on the login page fills it in). The login check runs in the browser, so do not treat it as real security.

## Website link

The "Website" buttons in the admin open the storefront. Set its address in a `.env` file:

```
VITE_WEBSITE_URL=https://your-website-domain.com
```

Without it, the admin uses `http://localhost:5173` (the storefront's default dev address).

## Pages

Every link in the admin menus (Retail, Wholesale, Auction, People, Report, Settings: 173 links) opens a working page.

- **Built by hand:** login, dashboard, orders (list, details, invoice print), in-house products (list, add, edit, view), categories, brands, customers (list + details), vendors (list + details), POS, inbox/messages and all 24 report pages.
- **Generated from the original page structure** (`src/admin/specs/*.json`, rendered by `src/admin/spec/SpecPage.jsx`): the remaining list, form and settings pages, for example coupons, deals, banners, refunds, wholesale and auction pages, wallet, withdraws, employees and settings. Tables support search, export, status toggles and delete. Forms validate required fields and save.
- **Sub-tabs without data:** about 65 sub-tabs inside some pages (for example Settings → Website Setup) show their tab bar and a "coming soon" card.
- **Report numbers:** these are calculated from the demo orders. Vendor commission is assumed to be 10%.

## Data

Changes made in the admin are saved in the browser's `localStorage` under `adminData`, `adminPages`, `adminPosHold` and `adminInbox`.

Orders placed on the website appear in the admin only when both are served from the same domain, because `localStorage` is shared per domain.

## Structure

```
src/
  main.jsx            app entry (router + toasts + admin)
  router.jsx          small client-side router
  admin/              admin app: AdminApp (routes + login guard), nav.js (menus), store.jsx (data),
                      pages/, components/, spec/ (generated page renderer), specs/ (page data), data/ (demo data)
  data/               catalog.js and productDetails.js (product info used by POS and product pages), siteData.js (logo)
public/
  admin/              admin icons and uploads
  images/             product, store and avatar images used by the admin
```
