# Kitiki → Shopify product import

| File | What it is |
|---|---|
| `kitiki-shopify-products.csv` | **Upload this.** All 40 books (Active) + 14 Reading Room products (Draft, hidden until launch). |
| `kitiki-shopify-template.csv` | Same columns with one example book. Copy its row to add new titles. |
| `kitiki-products.csv` | Older export (26 columns). Superseded by the files above; keep for reference only. |

Rebuild both files from the website catalogue at any time: `python3 _source/build_shopify_csv.py`.
If you fill details in the spreadsheet instead, also copy them into `website/data.js` (or the site's Admin panel), so the
website and Shopify show the same price and stock.

---

## 1. Fill these in first (the site's data doesn't have them yet)

| Column | Why it matters | Now |
|---|---|---|
| **Variant Price** / **Variant Compare At Price** | What customers pay / the struck-out MRP. Compare-at must be **higher** than price, or leave it blank. | Placeholder prices from `data.js` |
| **Variant Inventory Qty** | Real stock. `0` shows "Sold out" (policy `deny` stops overselling). | 25 for every book |
| **Variant Grams** | Shipping rates are calculated from weight. Weigh one copy with packing. | 250 for every book |
| **Variant Barcode** + **ISBN** metafield | ISBN-13, digits only (e.g. `9788126415656`). Lets Google Shopping list the book. When you add one, change **Google Shopping / Custom Product** to `FALSE`. | Empty |
| **Publisher** metafield and **Vendor** | Vendor is used for filtering in Shopify admin; set it to the publisher. | Empty / "Kitiki" |
| **Pages**, **Publication year** metafields | Shown on the product page if your theme displays them. | Empty |
| **Image Src** | Shopify downloads each cover from this URL during import, so the URL must be **public**. Covers are at `https://kitikibooks.com/img/covers/<handle>.jpg`, which only works **after the website is deployed** (`firebase deploy --only hosting`). Otherwise leave it blank and upload covers in Shopify afterwards. | Website URLs |
| **Reading Room rows**: Variant Price, Variant Grams, Variant Inventory Qty, Image Src | These products are `draft` with price `0`. Fill them in and change **Status** to `active` and **Published** to `TRUE` when each one launches. | Placeholders |

**Never change a Handle.** The website connects its checkout to Shopify by matching **Handle = the book's web address
slug** (e.g. `kanyasulkam`). A renamed handle breaks "Buy" for that book.

## 2. One-time Shopify setup (before the first import)

1. **Create the metafield definitions**, or Shopify silently ignores the 11 book-detail columns.
   Shopify admin → **Settings → Custom data → Products → Add definition**. Use exactly these namespace-and-key values:

   | Name | Namespace and key | Type |
   |---|---|---|
   | Telugu title | `custom.telugu_title` | Single line text |
   | Author | `custom.author` | Single line text |
   | Author in Telugu | `custom.author_telugu` | Single line text |
   | Book language | `custom.book_language` | Single line text |
   | Publisher | `custom.publisher` | Single line text |
   | ISBN | `custom.isbn` | Single line text |
   | Pages | `custom.pages` | Integer |
   | Binding | `custom.binding` | Single line text |
   | Publication year | `custom.publication_year` | Integer |
   | Kitiki window | `custom.kitiki_window` | Single line text |
   | Region | `custom.region` | Single line text |

   To show them on the product page: **Online Store → Themes → Customize → Product page → add a block → connect it to the metafield** (the "dynamic source" icon).
2. **Taxes**: printed books are GST-exempt in India, so book rows have **Variant Taxable = FALSE**. Reading Room products
   (stationery, décor) are **TRUE**. Set your GST rates in **Settings → Taxes and duties**. Confirm the rates with your accountant.
3. **Shipping**: create weight-based rates in **Settings → Shipping and delivery** (e.g. free above ₹799, as the website promises).
4. **Collections** can't be created by CSV. Create **automated collections** with the condition *Product tag is equal to …*:
   `Telugu books`, `English books`, `Friends`, `Journeys`, `Roots`, `Wisdom`, `Kids`, `Top 10`, `Reading Room`,
   one per writer (e.g. `Gurajada Apparao`), and per region (`Telangana`, `Rayalaseema`, `Coastal Andhra`, `Uttarandhra`), and per mood (`I want to laugh`, `Touch my heart`, `Make me think`…).

## 3. Editing the CSV safely

- Open it in **Google Sheets** (File → Import → Upload) and download it again as **CSV**. Telugu text survives.
  In Excel, open it via *Data → From Text/CSV* with **UTF-8**, then **Save As → "CSV UTF-8 (Comma delimited)"**.
  A plain "CSV" save in Excel turns Telugu into `????`.
- `TRUE` / `FALSE` must stay in capitals. Prices are plain numbers (`199`, not `₹199`).
- **Extra images** for a book: add a new row with **only** `Handle`, `Image Src`, `Image Position` (2, 3…) and `Image Alt Text`.
- **Variants** (e.g. Paperback ₹199 / Hardcover ₹399): set `Option1 Name` = `Binding` and give each variant its own row with the same
  Handle, its own `Option1 Value`, SKU, price, stock and grams. Leave Title/Body/Tags blank on the extra rows.
- Keep **Body (HTML)** valid HTML: `<p>…</p>` paragraphs and `<ul><li>…</li></ul>` lists.

## 4. Import

1. Shopify admin → **Products → Import → Add file** → choose `kitiki-shopify-products.csv`.
2. Tick **"Overwrite products with matching handles"** when re-importing updates (leave it unticked the first time if the store already has products you want to keep as they are).
3. **Preview** the first product, then **Import products**. Shopify emails you when it's done, with a list of any rows that failed.
4. Check a few products: cover shows, price and compare-at look right, the "Sold out" state is correct, and metafields are filled.

## 5. Connect the website checkout to Shopify

1. Open `https://<your-store>.myshopify.com/products.json?limit=250` and save the page as `products.json`.
2. Website **Admin → Settings → Shopify**: enter the store domain (e.g. `kitiki.myshopify.com`).
3. Website **Admin → Data → Import Shopify variant IDs** → choose `products.json`. It reports "N books linked to Shopify".
   From then on, the website's **Checkout** sends the bag straight to Shopify checkout (Razorpay runs inside Shopify).
