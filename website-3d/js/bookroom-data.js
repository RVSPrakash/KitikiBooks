/* Kitiki · Reading Room accessories — the catalogue for the upcoming range.
   Everything here is data: to launch a product, set status: 'live', add price and a store link (Shopify handle) and it appears
   as buyable. Crafts are from Andhra Pradesh & Telangana wherever possible (the store's roots). */
export const BOOKROOM_CATEGORIES = [
  {k: 'bookends', te: 'బుక్ ఎండ్స్', en: 'Bookends', ic: '🛕', d: 'పుస్తకాలను నిటారుగా నిలబెట్టే చేతి పని', dEn: 'Handcrafted guards that keep your shelf standing tall'},
  {k: 'bookmarks', te: 'బుక్‌మార్క్‌లు', en: 'Bookmarks', ic: '🔖', d: 'ఎక్కడ ఆపారో గుర్తుంచే అందమైన గుర్తులు', dEn: 'Beautiful ways to remember where you stopped'},
  {k: 'lamps', te: 'చదువు దీపాలు', en: 'Reading lamps', ic: '🪔', d: 'లాంతరు వెలుగులో రాత్రి చదువు', dEn: 'Lantern-warm light for late-night chapters'},
  {k: 'stands', te: 'పుస్తక పీఠాలు', en: 'Book stands', ic: '📖', d: 'పెద్ద పుస్తకాలు, పద్యాలు హాయిగా చదవడానికి', dEn: 'Rest big books and verse open, hands-free'},
  {k: 'shelves', te: 'షెల్ఫ్‌లు', en: 'Shelves', ic: '🪟', d: 'కిటికీ ఆకారపు గోడ అల్మారాలు', dEn: 'Window-shaped wall shelves for your favourites'},
  {k: 'covers', te: 'పుస్తక కవర్లు', en: 'Book sleeves', ic: '🧵', d: 'పోచంపల్లి ఇక్కత్, కలంకారీ వస్త్రపు సంచులు', dEn: 'Pochampally ikat & Kalamkari sleeves to carry stories'},
  {k: 'seating', te: 'చదువు మూల', en: 'Reading nook', ic: '🛋', d: 'గొంగడి దిండ్లు, నేల కుర్చీలు', dEn: 'Gongadi cushions and floor seating'},
  {k: 'stationery', te: 'స్టేషనరీ', en: 'Stationery', ic: '📅', d: 'రోజుకో పద్యం క్యాలెండర్, కంచి అంచు పుస్తకాలు', dEn: 'A-verse-a-day calendars and Kanchipuram-bordered notebooks'},
  {k: 'decor', te: 'అలంకరణ', en: 'Bookish décor', ic: '🦜', d: 'ఏటికొప్పాక బొమ్మలు, తెలుగు పద్యాల పోస్టర్లు', dEn: 'Etikoppaka toys and Telugu verse prints'},
];

/* status: 'soon' (waitlist) | 'live' (buyable). price in ₹ (null = to be announced). craft/region show on the card. */
export const BOOKROOM_ITEMS = [
  {id: 'br-tearoff-calendar', cat: 'stationery', te: 'రోజుకో పద్యం టియర్-ఆఫ్ క్యాలెండర్', en: 'Tear-Off Calendar · a Telugu verse a day', craft: '365 pages · 2027 · Vemana to Sri Sri', status: 'soon', price: null, hue: '#E8A317'},
  {id: 'br-kanchi-books', cat: 'stationery', te: 'కంచిపట్టు అంచు పుస్తకాలు', en: 'Kanchipuram Pattern Books', craft: 'Silk-border notebooks · set of 3', status: 'soon', price: null, hue: '#5B2A4C'},
  {id: 'br-gopuram-bookends', cat: 'bookends', te: 'గోపురం బుక్ ఎండ్స్', en: 'Gopuram brass bookends', craft: 'Brass · Tenali', status: 'soon', price: null, hue: '#C9962B'},
  {id: 'br-kondapalli-elephants', cat: 'bookends', te: 'కొండపల్లి ఏనుగుల జంట', en: 'Kondapalli elephant pair', craft: 'Tella poniki wood · Kondapalli', status: 'soon', price: null, hue: '#B8742C'},
  {id: 'br-kalamkari-bookmark', cat: 'bookmarks', te: 'కలంకారీ బుక్‌మార్క్', en: 'Kalamkari ribbon bookmark', craft: 'Hand-painted · Srikalahasti', status: 'soon', price: null, hue: '#7B4B2A'},
  {id: 'br-chilaka-bookmark', cat: 'bookmarks', te: 'చిలక బుక్‌మార్క్', en: 'Chilaka brass bookmark', craft: 'Brass · Kitiki original', status: 'soon', price: null, hue: '#3FA34D'},
  {id: 'br-lantern-lamp', cat: 'lamps', te: 'లాంతరు చదువు దీపం', en: 'Lantern reading lamp', craft: 'Iron & glass · warm LED', status: 'soon', price: null, hue: '#E8A317'},
  {id: 'br-clip-light', cat: 'lamps', te: 'పుస్తకం క్లిప్ లైట్', en: 'Book clip light', craft: 'Rechargeable · 3 warmths', status: 'soon', price: null, hue: '#FFC75A'},
  {id: 'br-pustaka-peetham', cat: 'stands', te: 'పుస్తక పీఠం', en: 'Pustaka peetham book stand', craft: 'Folding teak · carved', status: 'soon', price: null, hue: '#7B4B2A'},
  {id: 'br-kitiki-shelf', cat: 'shelves', te: 'కిటికీ గోడ షెల్ఫ్', en: 'Kitiki window wall shelf', craft: 'Painted wood · green shutters', status: 'soon', price: null, hue: '#1F6B57'},
  {id: 'br-ikat-sleeve', cat: 'covers', te: 'ఇక్కత్ పుస్తక సంచి', en: 'Pochampally ikat book sleeve', craft: 'Handloom · Pochampally', status: 'soon', price: null, hue: '#B83227'},
  {id: 'br-gongadi-cushion', cat: 'seating', te: 'గొంగడి చదువు దిండు', en: 'Gongadi reading cushion', craft: 'Deccani wool · Telangana', status: 'soon', price: null, hue: '#3B3129'},
  {id: 'br-etikoppaka-set', cat: 'decor', te: 'ఏటికొప్పాక బొమ్మల సెట్', en: 'Etikoppaka shelf toys', craft: 'Lacquered wood · Etikoppaka', status: 'soon', price: null, hue: '#D0473A'},
  {id: 'br-verse-print', cat: 'decor', te: 'పద్యం పోస్టర్', en: 'Telugu verse art print', craft: 'Giclée · Sri Sri, Vemana, Gurajada', status: 'soon', price: null, hue: '#2F3A6B'},
];

/* Hotspots in the 3D reading nook (scene coordinates) → category. */
export const BOOKROOM_HOTSPOTS = [
  {cat: 'shelves', pos: [-1.55, 1.75, -1.6]},
  {cat: 'bookends', pos: [-1.55, 1.15, -1.45]},
  {cat: 'lamps', pos: [1.45, 2.05, -0.9]},
  {cat: 'seating', pos: [0.55, 0.55, -0.2]},
  {cat: 'stands', pos: [-0.62, 0.66, 0.42]},
  {cat: 'bookmarks', pos: [0.1, 0.62, 0.78]},
  {cat: 'decor', pos: [0.2, 2.3, -1.85]},
  {cat: 'covers', pos: [1.25, 0.35, 0.65]},
];
