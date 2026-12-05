# కిటికీ · Kitiki in 3D

An immersive, WebGL version of the Kitiki store, served at **kitikibooks.com/3d/**. It has no build step, like the classic site:
plain HTML, CSS and ES modules, with Three.js r170 vendored in `vendor/three` (MIT), so it never depends on a CDN.

## What's inside
| Section | What it does |
|---|---|
| **Hero** | A carved teak Telugu window in a lime-washed wall, with a mango-leaf and marigold thoranam. **Scrolling opens the green shutters** and flies the camera through to the hand-drawn hero art. Books from the shelf float around it with their real covers (tap one), marigold petals drift, and **Chilaka** sits on the sill (tap for a surprise book). The view follows the pointer. |
| **Five windows** | Arched cards for నేస్తం · పయనం · మూలాలు · జ్ఞానం · పిల్లల కిటికీ that tilt in 3D, each with a fan of its covers. Clicking one opens that collection in the store. |
| **The shelf, in the round** | A 3D carousel on a teak plinth: drag, fling, use the arrows or the keyboard. It snaps to a book and fills the detail card (Buy on Kitiki / WhatsApp). Filters by window and English. |
| **Moods** | Flip cards: the cover on the front, the blurb and price on the back. |
| **Quote band** | Rotating Telugu lines (Sri Sri, Gurajada, Vemana) from `data.js`. |
| **✨ Reading Room** (new, coming soon) | A **3D reading nook**: red-oxide floor, ikat rug, Gongadi cushion, lantern lamp with flicker, window shelf with brass Gopuram bookends, Etikoppaka toys, a Sri Sri verse print, and a pustaka peetham with an open book. **Glowing hotspots** mark each accessory category; tapping one glides the camera there and filters the catalogue. Each product card shows its **own 3D-rendered model**, and readers can mark "♡ Want it" and **join the waitlist** (saved on the device, with a pre-filled WhatsApp confirmation to the shop). |

Also: **Saved (♡) and Bag (👜)** in the nav (heart buttons on every book, a Saved drawer); they use the classic store's `kitiki-wish` / `kitiki-cart` storage, so the wishlist and bag carry straight into the store's checkout. Store links resolve to the local classic site when opened from disk, and to the same site (`/book/…`, `/checkout`) when deployed.
Also: Telugu/English toggle, Lantern (dark) mode (the 3D lighting changes too), reveal-on-scroll, a nav that hides on scroll, magnetic buttons, film grain and a loading screen with real progress.

## Launching Reading Room products
Everything lives in **`js/bookroom-data.js`**:
- `BOOKROOM_CATEGORIES`: the 8 categories (bookends, bookmarks, lamps, stands, shelves, sleeves, reading nook, décor).
- `BOOKROOM_ITEMS`: products. To start selling one, set `status: 'live'`, add `price` (₹) and `link` (its Shopify/Kitiki product URL). Optionally add `img: 'assets/bookroom/<file>.jpg'` to show a photo instead of the 3D render.
- `BOOKROOM_HOTSPOTS`: where each category's glowing dot sits in the 3D room.

To give a new product its own 3D model, add a builder for its `id` in `js/products3d.js`. Without one, the card shows the category icon.

Waitlist entries are stored in the reader's browser (`localStorage: kitiki-bookroom-waitlist`), and the success message offers a one-tap WhatsApp confirmation to the shop's number, so the shop actually receives them. To collect them centrally, add a `bookroomWaitlist` collection to `firestore.rules` (create-only, like `stockAlerts`) and post the form there.

## Building
The page runs ONE classic script, `js/kitiki3d.js`, bundled from the ES modules in `js/` (Chrome refuses modules over
`file://`, so this is what makes double-clicking `index.html` work). After editing anything in `js/`:
```bash
npm i -g esbuild                  # once
website-3d/tools/bundle.sh        # → js/kitiki3d.js + assets/inline-textures.js (textures for file:// previews)
```

## Keeping it in sync with the store
```bash
website-3d/tools/sync.sh          # copies data.js, covers, fonts and brand images from website/
python3 _source/build_seo.py      # builds dist/ for Firebase: classic site + this site at dist/3d (runs sync.sh itself)
firebase deploy --only hosting
```
Book links point to `https://kitikibooks.com/book/<slug>` (the `STORE` constant at the top of `js/main.js`).

## Performance & accessibility
- Each 3D scene renders only while it's on screen (and the tab is visible). Pixel ratio is capped, and phones get fewer floating books, no antialiasing and simpler shadows.
- `prefers-reduced-motion`: no auto-animation, no drifting petals, and the shutters follow scroll directly.
- No WebGL (test with `index.html?nogl`): the hero falls back to the illustration, the shelf to a scrolling row of covers, and the room to a still image. Everything stays usable.
- Keyboard: skip link, focus rings, arrow keys on the shelf, real buttons for hotspots and cards, and dialogs that close with Esc.
- The classic store has its own 2D Reading Room page (`#/reading-room`, data in `website/data.js` → `BOOKROOM`).
