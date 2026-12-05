/* Kitiki — seed catalogue & static config.
   The admin panel (#/admin) saves edits to the browser (localStorage); this file is only the
   starting catalogue and the "Reset to sample" source. Prices are placeholders. */

/* English names & blurbs (bilingual store). */
const AUTHOR_EN = {
 'గురజాడ అప్పారావు':'Gurajada Apparao','శ్రీశ్రీ':'Sri Sri','సత్యం శంకరమంచి':'Satyam Sankaramanchi','మొక్కపాటి నరసింహశాస్త్రి':'Mokkapati Narasimha Sastry',
 'విశ్వనాథ సత్యనారాయణ':'Viswanatha Satyanarayana','బుచ్చిబాబు':'Buchi Babu','చలం':'Chalam','త్రిపురనేని గోపీచంద్':'Tripuraneni Gopichand',
 'ఉన్నవ లక్ష్మీనారాయణ':'Unnava Lakshminarayana','చిలకమర్తి లక్ష్మీనరసింహం':'Chilakamarthi Lakshmi Narasimham','సురవరం ప్రతాపరెడ్డి':'Suravaram Pratapa Reddy',
 'వంశీ':'Vamsy','సన్నపురెడ్డి వెంకటరామిరెడ్డి':'Sannapureddy Venkatarami Reddy','విద్వాన్ విశ్వం':'Vidwan Viswam','వట్టికోట ఆళ్వారుస్వామి':'Vattikota Alwar Swamy',
 'దాశరథి రంగాచార్య':'Dasarathi Rangacharya','కాళీపట్నం రామారావు':'Kalipatnam Rama Rao','చాగంటి సోమయాజులు':'Chaganti Somayajulu','విష్ణుశర్మ':'Vishnu Sharma',
 'సంకలనం':'Anthology','వేమన':'Vemana','బద్దెన':'Baddena','దేవరకొండ బాలగంగాధర తిలక్':'Devarakonda Balagangadhara Tilak','యండమూరి వీరేంద్రనాథ్':'Yandamoori Veerendranath',
 'ముళ్ళపూడి వెంకటరమణ':'Mullapudi Venkata Ramana','రావూరి భరద్వాజ':'Ravuri Bharadwaja','బి.వి.ఎస్. రామారావు':'B.V.S. Rama Rao'
};
const BLURB_EN = {
 1:'A century-old play that still makes us laugh and think.',2:'The book that changed the course of Telugu poetry.',3:'A hundred short stories from a village on the Krishna.',
 4:'The home address of Telugu humour.',5:'The great Jnanpith-winning novel.',6:'What remains in the end? The journey of a mind.',7:'A bold novel about love and freedom.',
 8:'The first psychological novel in Telugu.',9:'Village life in the days of the freedom struggle.',10:'A novel that will leave you in splits.',
 11:'How our ancestors really lived: a social history.',12:'Godavari village folk, laughter and tears together.',13:'A young shepherd takes his flock into the forest during a drought.',
 14:'The song of Rayalaseema life on the banks of the Penna.',15:'A novel of the Telangana people’s struggle.',16:'Village life and its sorrows in the Nizam era.',
 17:'A milestone in the history of the Telugu short story.',18:'Short stories that hold a whole life.',19:'Life lessons in animal tales.',20:'Tenali Ramalinga: another name for wit.',
 21:'Betala’s riddles, riding on King Vikramarka’s shoulder.',22:'Viswadabhirama, vinura Vema: verses for life.',23:'The moral verses we learnt at school.',
 24:'A tragic love story set in Madurai.',25:'Poetry like moonlight.',26:'Don’t read this alone at night!',27:'A love that began with one phone call.',
 28:'The most-read self-help book in Telugu.',29:'The mischief of Budugu, the little firecracker.',30:'An autobiography that makes you laugh and cry.',
 31:'The light and shadow of the film world, by a Jnanpith author.',32:'Stories born on the banks of the Godavari.'
};

const SEED = [
 [1,'కన్యాశుల్కం','Kanyasulkam','గురజాడ అప్పారావు',180,220,'moolalu',['laugh','think'],'uttara',3,'వందేళ్లు దాటినా నవ్విస్తూ, ఆలోచింపజేసే నాటకం.'],
 [2,'మహాప్రస్థానం','Maha Prasthanam','శ్రీశ్రీ',120,150,'gnanam',['think','heart'],'',1,'తెలుగు కవిత్వం దిశ మార్చిన పుస్తకం.'],
 [3,'అమరావతి కథలు','Amaravati Kathalu','సత్యం శంకరమంచి',250,300,'payanam',['heart','old'],'kosta',2,'కృష్ణా తీరపు ఊరి నుంచి వంద చిన్న కథలు.'],
 [4,'బారిస్టర్ పార్వతీశం','Barrister Parvateesam','మొక్కపాటి నరసింహశాస్త్రి',220,0,'nestham',['laugh'],'kosta',5,'తెలుగు హాస్యానికి చిరునామా.'],
 [5,'వేయిపడగలు','Veyipadagalu','విశ్వనాథ సత్యనారాయణ',650,750,'moolalu',['think','old'],'kosta',0,'జ్ఞానపీఠం అందుకున్న మహా నవల.'],
 [6,'చివరకు మిగిలేది','Chivaraku Migiledi','బుచ్చిబాబు',200,0,'payanam',['heart','think'],'',7,'జీవితంలో చివరకు మిగిలేదేమిటి? ఒక మనసు చేసిన ప్రయాణం.'],
 [7,'మైదానం','Maidanam','చలం',150,0,'payanam',['love','think'],'',0,'ప్రేమ, స్వేచ్ఛల మీద ధైర్యంగా రాసిన నవల.'],
 [8,'అసమర్థుని జీవయాత్ర','Asamardhuni Jeevayatra','త్రిపురనేని గోపీచంద్',160,0,'gnanam',['think'],'',0,'తెలుగులో తొలి మనోవైజ్ఞానిక నవల.'],
 [9,'మాలపల్లి','Malapalli','ఉన్నవ లక్ష్మీనారాయణ',300,0,'moolalu',['think'],'',0,'స్వాతంత్ర్య ఉద్యమ కాలపు గ్రామ జీవితం.'],
 [10,'గణపతి','Ganapati','చిలకమర్తి లక్ష్మీనరసింహం',140,0,'nestham',['laugh'],'',0,'పొట్ట చెక్కలయ్యే నవ్వుల నవల.'],
 [11,'ఆంధ్రుల సాంఘిక చరిత్ర','Andhrula Sanghika Charitra','సురవరం ప్రతాపరెడ్డి',350,400,'moolalu',['think','old'],'telangana',0,'మన పూర్వీకులు ఎలా బతికారో చెప్పే చరిత్ర.'],
 [12,'మా పసలపూడి కథలు','Maa Pasalapudi Kathalu','వంశీ',299,350,'nestham',['old','laugh','heart'],'kosta',4,'గోదావరి పల్లె మనుషుల కథలు, నవ్వు, కన్నీరు కలిపి.'],
 [13,'కొండపొలం','Kondapolam','సన్నపురెడ్డి వెంకటరామిరెడ్డి',275,0,'payanam',['heart','thrill'],'seema',9,'కరువులో గొర్రెలతో అడవికి వెళ్ళిన ఒక యువకుడి ప్రయాణం.'],
 [14,'పెన్నేటి పాట','Penneti Paata','విద్వాన్ విశ్వం',120,0,'moolalu',['heart'],'seema',0,'పెన్నా నది ఒడ్డున రాయలసీమ బతుకు పాట.'],
 [15,'ప్రజల మనిషి','Prajala Manishi','వట్టికోట ఆళ్వారుస్వామి',220,0,'moolalu',['think'],'telangana',0,'తెలంగాణ ప్రజా పోరాటాన్ని చూపిన నవల.'],
 [16,'చిల్లర దేవుళ్ళు','Chillara Devullu','దాశరథి రంగాచార్య',200,0,'payanam',['think','heart'],'telangana',10,'నిజాం కాలపు పల్లె జీవితం, దాని బాధలు.'],
 [17,'యజ్ఞం','Yagnam','కాళీపట్నం రామారావు',180,0,'gnanam',['think'],'uttara',0,'తెలుగు కథ చరిత్రలో ఒక మైలురాయి.'],
 [18,'చాసో కథలు','Chaso Kathalu','చాగంటి సోమయాజులు',230,0,'payanam',['heart','think'],'uttara',0,'చిన్న కథలో పెద్ద జీవితాన్ని చూపిన కథలు.'],
 [19,'పంచతంత్రం','Panchatantram','విష్ణుశర్మ',199,249,'kids',['laugh','think'],'',0,'జంతువుల కథల్లో జీవిత పాఠాలు.'],
 [20,'తెనాలి రామకృష్ణ కథలు','Tenali Ramakrishna Kathalu','సంకలనం',99,0,'kids',['laugh','old'],'',0,'తెలివికి మరో పేరు, తెనాలి రామలింగడు.'],
 [21,'బేతాళ కథలు','Betala Kathalu','సంకలనం',120,0,'kids',['thrill','old'],'',0,'విక్రమార్కుడి భుజం మీద బేతాళుడి ప్రశ్నలు.'],
 [22,'వేమన పద్యాలు','Vemana Padyalu','వేమన',90,0,'gnanam',['think'],'',0,'విశ్వదాభిరామ వినుర వేమ.'],
 [23,'సుమతీ శతకం','Sumathi Satakam','బద్దెన',80,0,'gnanam',['think','old'],'',0,'బడిలో నేర్చుకున్న నీతి పద్యాలు.'],
 [24,'ఏకవీర','Ekaveera','విశ్వనాథ సత్యనారాయణ',180,0,'payanam',['love','heart'],'',0,'మధుర నేపథ్యంలో ఒక విషాద ప్రేమకథ.'],
 [25,'అమృతం కురిసిన రాత్రి','Amrutham Kurisina Ratri','దేవరకొండ బాలగంగాధర తిలక్',160,0,'payanam',['love','heart'],'',6,'వెన్నెల లాంటి కవిత్వం.'],
 [26,'తులసీదళం','Tulasidalam','యండమూరి వీరేంద్రనాథ్',250,0,'payanam',['thrill'],'',8,'రాత్రి ఒంటరిగా చదవకండి!'],
 [27,'వెన్నెల్లో ఆడపిల్ల','Vennello Aadapilla','యండమూరి వీరేంద్రనాథ్',180,0,'payanam',['love'],'',0,'ఒక ఫోన్ కాల్‌తో మొదలైన ప్రేమ.'],
 [28,'విజయానికి ఐదు మెట్లు','Vijayaniki Aidu Metlu','యండమూరి వీరేంద్రనాథ్',150,0,'gnanam',['think'],'',0,'తెలుగులో ఎక్కువ మంది చదివిన self-help.'],
 [29,'బుడుగు','Budugu','ముళ్ళపూడి వెంకటరమణ',199,0,'kids',['laugh','old'],'',0,'చిచ్చర పిడుగు బుడుగు అల్లరి.'],
 [30,'కోతి కొమ్మచ్చి','Kothi Kommachi','ముళ్ళపూడి వెంకటరమణ',450,520,'nestham',['laugh','old','heart'],'',0,'నవ్విస్తూ ఏడిపించే ఆత్మకథ.'],
 [31,'పాకుడురాళ్ళు','Pakudu Rallu','రావూరి భరద్వాజ',400,0,'payanam',['think','heart'],'',0,'సినిమా లోకపు వెలుగు నీడలు; జ్ఞానపీఠ రచయిత.'],
 [32,'గోదావరి కథలు','Godavari Kathalu','బి.వి.ఎస్. రామారావు',220,0,'nestham',['old','heart'],'kosta',0,'గోదారి గట్టు మీద పుట్టిన కథలు.'],
 /* ---- English books: r[11] = book language, r[12] = English blurb, r[13] = English author name ---- */
 [33,'Girls for Sale: Kanyasulkam','Girls for Sale: Kanyasulkam','గురజాడ అప్పారావు',395,450,'moolalu',['laugh','think'],'uttara',0,'గురజాడ "కన్యాశుల్కం" నాటకానికి ఇంగ్లీష్ అనువాదం.','English',"Gurajada's classic play Kanyasulkam, in English translation by Velcheru Narayana Rao."],
 [34,'Classical Telugu Poetry','Classical Telugu Poetry','Velcheru Narayana Rao & David Shulman',499,0,'gnanam',['think','old'],'',0,'వెయ్యేళ్ళ తెలుగు కవిత్వం నుంచి ఎంపిక చేసిన పద్యాలు, ఇంగ్లీష్‌లో.','English','A thousand years of Telugu poetry, selected and translated into English.'],
 [35,'A Poem at the Right Moment','A Poem at the Right Moment','Velcheru Narayana Rao & David Shulman',350,0,'gnanam',['think','laugh'],'',0,'చమత్కారం, జ్ఞానం నిండిన తెలుగు చాటువులు, ఇంగ్లీష్ అనువాదంలో.','English','Witty, wise Telugu chatu verses, translated into English.'],
 [36,'Malgudi Days','Malgudi Days','R. K. Narayan',199,250,'nestham',['laugh','old','heart'],'',0,'మాల్గుడి అనే చిన్న ఊరి మనుషుల కథలు.','English','Stories of the people of Malgudi, a small South Indian town.'],
 [37,'The Guide','The Guide','R. K. Narayan',225,0,'payanam',['heart','think'],'',0,'టూరిస్ట్ గైడ్ రాజు అనుకోకుండా స్వామిగా మారిన కథ.','English','Raju the tourist guide becomes a reluctant holy man.'],
 [38,'Wings of Fire','Wings of Fire','A. P. J. Abdul Kalam',299,350,'gnanam',['think','heart'],'',0,'రామేశ్వరం నుంచి రాకెట్ల దాకా, అబ్దుల్ కలాం ఆత్మకథ.','English','The autobiography of A. P. J. Abdul Kalam, from Rameswaram to rockets.'],
 [39,"Grandma's Bag of Stories","Grandma's Bag of Stories",'Sudha Murty',199,250,'kids',['laugh','old'],'',0,'అమ్మమ్మ సంచిలోంచి వచ్చే కథలు, పిల్లల కోసం.','English',"A grandmother's bag full of stories, for children."],
 [40,'Wise and Otherwise','Wise and Otherwise','Sudha Murty',250,0,'nestham',['heart','think'],'',0,'జీవితంలో కలిసిన మనుషుల గురించి చిన్న నిజ కథనాలు.','English','True-life sketches of the people Sudha Murty met along the way.']
].map(r => ({
  id: r[0], t: r[1], en: r[2], a: r[3], ae: AUTHOR_EN[r[3]] || '', p: r[4], mrp: r[5], pl: r[6], moods: r[7], reg: r[8], rank: r[9],
  blurb: r[10], about: r[10], blurbEn: BLURB_EN[r[0]] || r[12] || '', aboutEn: BLURB_EN[r[0]] || r[12] || '',
  slug: r[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
  pub: '', isbn: '', pages: 0, weight: 250, lang: r[11] || 'తెలుగు', binding: 'Paperback', year: 0,
  stock: 25, cover: '', back: '', tags: [], featured: false, created: 0
}));

const PILLARS = [
 {k:'nestham',name:'Friends',dEn:'Books that make you smile and stay by your side',em:'📗',te:'నేస్తం',en:'Nestham · Friend',d:'నవ్వించే, తోడుండే పుస్తకాలు',bg:'linear-gradient(150deg,#2A8A70,#1F6B57)',c:'#1F6B57'},
 {k:'payanam',name:'Journeys',dEn:'Novels and life stories that move the heart',em:'💛',te:'పయనం',en:'Payanam · Journey',d:'మనసును కదిలించే నవలలు, జీవిత కథలు',bg:'linear-gradient(150deg,#D0473A,#9E2A20)',c:'#B83227'},
 {k:'moolalu',name:'Roots',dEn:'Our history, culture and classics',em:'🏛',te:'మూలాలు',en:'Moolalu · Roots',d:'మన చరిత్ర, సంస్కృతి, క్లాసిక్స్',bg:'linear-gradient(150deg,#946038,#6A3F22)',c:'#7B4B2A'},
 {k:'gnanam',name:'Wisdom',dEn:'Ideas, philosophy and verse',em:'🪔',te:'జ్ఞానం',en:'Gnanam · Wisdom',d:'ఆలోచనలు, తత్వం, పద్యాలు',bg:'linear-gradient(150deg,#3B4A86,#26305E)',c:'#2F3A6B'},
 {k:'kids',name:'Kids',dEn:'From Budugu to Betala',em:'🧒',te:'పిల్లల కిటికీ',en:'Pillala Kitiki · Kids',d:'బుడుగు నుంచి బేతాళుడి దాకా',bg:'linear-gradient(150deg,#F0B43A,#D98E0B)',c:'#D98E0B'}
];
const MOODS = [
 {k:'laugh',en:'😂 I want to laugh',l:'😂 నవ్వుకోవాలి'},{k:'heart',en:'🥹 Touch my heart',l:'🥹 మనసు తడవాలి'},{k:'love',en:'💘 Fall in love',l:'💘 ప్రేమలో పడాలి'},
 {k:'thrill',en:'😱 Thrill me',l:'😱 గుండె దడ'},{k:'think',en:'🤔 Make me think',l:'🤔 ఆలోచించాలి'},{k:'old',en:'🕰 Good old days',l:'🕰 పాత రోజులు'}
];
const REGIONS = [
 {k:'telangana',en:'Telangana',dEn:'Struggle, villages, the people’s voice',sayEn:'“Em jestunnav?”',ic:'🏰',te:'తెలంగాణ',d:'పోరాటం, పల్లె, ప్రజల గొంతు',say:'"ఏం జేస్తున్నవ్?"',c:'#C4622D'},
 {k:'seema',en:'Rayalaseema',dEn:'Drought, hills and courage',sayEn:'“Emappa, bagundava?”',ic:'⛰',te:'రాయలసీమ',d:'కరువు, కొండలు, గుండె ధైర్యం',say:'"ఏమప్పా, బాగుండావా?"',c:'#7B4B2A'},
 {k:'kosta',en:'Coastal Andhra',dEn:'Godavari, Krishna, green fields',sayEn:'“Evandi, bavunnara?”',ic:'🌾',te:'కోస్తాంధ్ర',d:'గోదారి, కృష్ణ, పచ్చని పొలాలు',say:'"ఏవండీ, బావున్నారా?"',c:'#1F6B57'},
 {k:'uttara',en:'Uttarandhra',dEn:'The sea, reform, straight talk',sayEn:'“Eti sangathi?”',ic:'🌊',te:'ఉత్తరాంధ్ర',d:'సముద్రం, సంస్కరణ, సూటి కథ',say:'"ఏటి సంగతి?"',c:'#2F3A6B'}
];
const BUNDLES = [
 {en:'The laughter bundle',dEn:'Three classics that will leave you in splits',t:'నవ్వుల కట్ట',d:'పొట్ట చెక్కలయ్యే మూడు క్లాసిక్స్',ids:[4,10,29],p:449},
 {en:'The Jnanpith pair',dEn:'Two great works by Jnanpith authors',t:'జ్ఞానపీఠ జంట',d:'జ్ఞానపీఠ రచయితల రెండు మహా రచనలు',ids:[5,31],p:899},
 {en:'The kids’ box',dEn:'Four story books for the holidays',t:'పిల్లల పెట్టె',d:'సెలవుల కోసం నాలుగు కథల పుస్తకాలు',ids:[19,20,21,29],p:499}
];
const QUOTES = [
 ['మరో ప్రపంచం, మరో ప్రపంచం, మరో ప్రపంచం పిలిచింది!','శ్రీశ్రీ · మహాప్రస్థానం','Another world, another world, another world is calling!','Sri Sri · Maha Prasthanam'],
 ['దేశమంటే మట్టి కాదోయ్, దేశమంటే మనుషులోయ్.','గురజాడ అప్పారావు','A country is not its soil; a country is its people.','Gurajada Apparao'],
 ['ఉప్పు కప్పురంబు నొక్క పోలికనుండు, చూడ చూడ రుచుల జాడ వేరు.','వేమన','Salt and camphor look alike; taste them and you know the difference.','Vemana'],
 ['దేశమును ప్రేమించుమన్నా, మంచి అన్నది పెంచుమన్నా.','గురజాడ అప్పారావు','Love your country, my friend, and grow all that is good.','Gurajada Apparao']
];
const CHILAKA = ['ఈ రోజు ఏం చదువుదాం? 🦜','బుడుగు చదివారా? నవ్వి నవ్వి పడిపోతారు!','కరెంట్ పోయినా కథ ఆగదు!','నన్ను నొక్కండి, ఒక పుస్తకం చెప్తా!','₹799 దాటితే డెలివరీ ఫ్రీ 😉','విదేశాల్లో ఉన్నారా? WhatsApp లో ఆర్డర్ చేయండి 🌍'];
const CHILAKA_EN = ['What shall we read today? 🦜','Read Budugu yet? You’ll laugh till you fall!','Power cut? The story goes on!','Tap me, I’ll pick you a book!','Free delivery above ₹799 😉','Living abroad? Order on WhatsApp 🌍'];
const STATES = ['Andhra Pradesh','Telangana','Karnataka','Tamil Nadu','Maharashtra','Odisha','Chhattisgarh','Kerala','Delhi','Gujarat','West Bengal','Uttar Pradesh','Madhya Pradesh','Rajasthan','Punjab','Haryana','Bihar','Jharkhand','Assam','Goa','Uttarakhand','Himachal Pradesh','Jammu & Kashmir','Puducherry','Other'];
/* Social profiles (also used in Google's structured data "sameAs"). Register these handles, or change them here. */
const SOCIAL = {
  instagram: 'https://www.instagram.com/kitikibooks',
  facebook: 'https://www.facebook.com/kitikibooks',
  threads: 'https://www.threads.net/@kitikibooks',
  youtube: ''
};
/* Domain verification codes (paste only the content="…" value). The SEO build adds them to every page. */
const SEO_VERIFY = {
  google: '',     // Google Search Console → HTML tag
  facebook: '',   // Meta Business Suite → Brand safety → Domains → meta-tag
  bing: '',       // Bing Webmaster Tools → HTML meta tag
  pinterest: ''
};
const DEFAULT_SETTINGS = {
  free: 799, shipFee: 49, shipMin: 4, shipMax: 7, dealN: 4, dealPct: 10,
  wa: '916281436158', email: 'hello@kitiki.in',
  /* Admin password: only its SHA-256 fingerprint lives here, never the password itself.
     Change it in Admin → Settings (stored per browser) or regenerate:  python3 -c "import hashlib;print(hashlib.sha256(b'NEW').hexdigest())" */
  adminPinHash: '49779e95553705cd21f366ababfe9f58a7f33fd755c9e3bf06f3e95f8c6f636c',
  /* Business & legal details shown on the legal pages and footer (Consumer Protection (E-Commerce) Rules, 2020). Fill the blanks in Admin → Settings. */
  legalName: 'Kitiki', owner: 'Prakash RVS', address: '', gstin: '', city: '',
  shopifyDomain: '',
  phone: '+91 62814 36158', hours: 'Mon–Sat, 10 am – 7 pm IST', grievanceName: 'Prakash RVS', grievanceEmail: 'hello@kitiki.in',
  coupons: [{code:'TOLIKATHA', pct:10}]
};
const ORDER_STEPS = [['placed','📝','ఆర్డర్ అందింది','Order placed'],['packed','📦','ప్యాక్ చేశాం','Packed'],['shipped','🚚','బయలుదేరింది','Shipped'],['delivered','🏠','గడప దగ్గర','Delivered']];

/* ---- Reading Room: reading accessories (coming soon). Edit here to add products; set status:'live', price and link to sell one.
   art = which 2D illustration the card draws (see brArt in app.js). ---- */
const BOOKROOM_CATS = [
  {k: 'stationery', te: 'స్టేషనరీ', en: 'Stationery', ic: '📅'},
  {k: 'bookmarks', te: 'బుక్‌మార్క్‌లు', en: 'Bookmarks', ic: '🔖'},
  {k: 'bookends', te: 'బుక్ ఎండ్స్', en: 'Bookends', ic: '🛕'},
  {k: 'lamps', te: 'చదువు దీపాలు', en: 'Reading lamps', ic: '🪔'},
  {k: 'stands', te: 'పుస్తక పీఠాలు', en: 'Book stands', ic: '📖'},
  {k: 'covers', te: 'పుస్తక సంచులు', en: 'Book sleeves', ic: '🧵'},
  {k: 'shelves', te: 'షెల్ఫ్‌లు', en: 'Shelves', ic: '🪟'},
  {k: 'nook', te: 'చదువు మూల', en: 'Reading nook', ic: '🛋'},
  {k: 'decor', te: 'అలంకరణ', en: 'Bookish décor', ic: '🦜'}
];
const BOOKROOM = [
  {id: 'br-tearoff-calendar', cat: 'stationery', art: 'calendar', featured: true, te: 'రోజుకో పద్యం టియర్-ఆఫ్ క్యాలెండర్', en: 'Tear-Off Calendar', craft: 'A Telugu verse a day · 365 pages · 2027', craftTe: 'రోజుకో తెలుగు పద్యం · 365 పేజీలు · 2027', status: 'soon', price: 0},
  {id: 'br-kanchi-books', cat: 'stationery', art: 'kanchi', featured: true, te: 'కంచిపట్టు అంచు పుస్తకాలు', en: 'Kanchipuram Pattern Books', craft: 'Silk-saree border notebooks · set of 3', craftTe: 'కంచి పట్టు అంచు నోట్‌బుక్‌లు · 3 సెట్', status: 'soon', price: 0},
  {id: 'br-verse-postcards', cat: 'stationery', art: 'postcards', te: 'పద్యాల పోస్ట్‌కార్డులు', en: 'Telugu verse postcards', craft: '12 cards · Sri Sri, Vemana, Gurajada', craftTe: '12 కార్డులు · శ్రీశ్రీ, వేమన, గురజాడ', status: 'soon', price: 0},
  {id: 'br-reading-journal', cat: 'stationery', art: 'journal', te: 'కిటికీ చదువు డైరీ', en: 'Kitiki reading journal', craft: 'Log 52 books · quotes & reviews', craftTe: '52 పుస్తకాల జాబితా · మాటలు, సమీక్షలు', status: 'soon', price: 0},
  {id: 'br-kalamkari-bookmark', cat: 'bookmarks', art: 'bookmark', featured: true, te: 'కలంకారీ బుక్‌మార్క్‌లు', en: 'Kalamkari bookmarks', craft: 'Hand-painted · Srikalahasti · set of 4', craftTe: 'చేతి చిత్రం · శ్రీకాళహస్తి · 4 సెట్', status: 'soon', price: 0},
  {id: 'br-chilaka-bookmark', cat: 'bookmarks', art: 'parrot', te: 'చిలక ఇత్తడి బుక్‌మార్క్', en: 'Chilaka brass bookmark', craft: 'Brass · Kitiki original', craftTe: 'ఇత్తడి · కిటికీ ప్రత్యేకం', status: 'soon', price: 0},
  {id: 'br-gopuram-bookends', cat: 'bookends', art: 'gopuram', te: 'గోపురం బుక్ ఎండ్స్', en: 'Gopuram brass bookends', craft: 'Brass · Tenali', craftTe: 'ఇత్తడి · తెనాలి', status: 'soon', price: 0},
  {id: 'br-lantern-lamp', cat: 'lamps', art: 'lantern', featured: true, te: 'లాంతరు చదువు దీపం', en: 'Lantern reading lamp', craft: 'Iron & glass · warm LED', craftTe: 'ఇనుము, గాజు · వెచ్చని LED', status: 'soon', price: 0},
  {id: 'br-pustaka-peetham', cat: 'stands', art: 'stand', te: 'పుస్తక పీఠం', en: 'Pustaka peetham book stand', craft: 'Folding teak · carved', craftTe: 'మడత టేకు · చెక్కడం', status: 'soon', price: 0},
  {id: 'br-ikat-sleeve', cat: 'covers', art: 'ikat', te: 'పోచంపల్లి ఇక్కత్ పుస్తక సంచి', en: 'Pochampally ikat book sleeve', craft: 'Handloom · Pochampally', craftTe: 'చేనేత · పోచంపల్లి', status: 'soon', price: 0},
  {id: 'br-kitiki-shelf', cat: 'shelves', art: 'shelf', te: 'కిటికీ గోడ షెల్ఫ్', en: 'Kitiki window wall shelf', craft: 'Painted wood · green shutters', craftTe: 'రంగు చెక్క · ఆకుపచ్చ రెక్కలు', status: 'soon', price: 0},
  {id: 'br-gongadi-cushion', cat: 'nook', art: 'cushion', te: 'గొంగడి చదువు దిండు', en: 'Gongadi reading cushion', craft: 'Deccani wool · Telangana', craftTe: 'దక్కనీ ఉన్ని · తెలంగాణ', status: 'soon', price: 0},
  {id: 'br-etikoppaka-toys', cat: 'decor', art: 'toys', te: 'ఏటికొప్పాక షెల్ఫ్ బొమ్మలు', en: 'Etikoppaka shelf toys', craft: 'Lacquered wood · Etikoppaka', craftTe: 'లక్క చెక్క · ఏటికొప్పాక', status: 'soon', price: 0},
  {id: 'br-aksharam-poster', cat: 'decor', art: 'poster', te: 'అ ఆ అక్షరాల పోస్టర్', en: 'Telugu aksharalu poster', craft: 'For kids’ rooms · A3', craftTe: 'పిల్లల గదికి · A3', status: 'soon', price: 0}
];
