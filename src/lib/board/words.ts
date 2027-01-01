import type { Scene } from './paint';
/** The words of a screen, for screen readers (the board itself is a drawn picture). */
export function sceneWords(scene: Scene | undefined): string {
  if (!scene) return 'Empty screen';
  if (scene.kind === 'menu') return `${scene.shop && scene.shop !== scene.title ? `${scene.shop}. ` : ''}${scene.title ? `${scene.title}. ` : ''}${scene.items.map((item) => `${item.name}${item.sold ? ', sold out' : item.price ? `, ${item.price}` : ''}`).join('. ')}`;
  if (scene.kind === 'notice') return [scene.tag, scene.title, scene.body].filter(Boolean).join('. ');
  return `${scene.heading}. ${scene.counters.map((counter) => `${counter.name} ${counter.token}`).join('. ')}. ${scene.facts.join('. ')}`;
}

/** Finds a drawing for an item from its name, in English and the common Hindi words, so a pasted list gets pictures by itself. */
const WORDS: Array<[RegExp, string]> = [
  [/washing machine/i, 'washer'], [/smart tv|television|\btv\b/i, 'tv'], [/laptop/i, 'laptop'], [/fridge|refrigerator/i, 'fridge'], [/air condition|\bac\b/i, 'ac'], [/headphone|earphone|earbud/i, 'headphones'], [/speaker/i, 'speaker'], [/\bfan\b/i, 'fan'], [/lamp|bulb|\bled\b|light\b/i, 'bulb'], [/sofa|couch/i, 'sofa'], [/\bbed\b|mattress|\brooms?\b/i, 'bed'], [/chair|table\b|furniture/i, 'chair'], [/cookware|\bpan\b|utensil|cooker/i, 'pan'], [/wall paint|primer/i, 'paint'], [/indoor plant|flower pot/i, 'plant'],
  [/dress\b|gown|frock/i, 'dress'], [/kurta|kurti|salwar/i, 'kurta'], [/jeans/i, 'trousers'], [/shoe|sandal|slipper/i, 'shoe'], [/handbag|purse|school bag|backpack/i, 'handbag'], [/sunglasses|spectacles/i, 'glasses'], [/perfume|cosmetic|make ?up/i, 'perfume'], [/\btoys?\b|teddy/i, 'teddy'], [/necklace|mangalsutra/i, 'necklace'], [/\bring\b|diamond/i, 'ring'], [/wrist watch|watches/i, 'watch'], [/gold \d|silver/i, 'gold'],
  [/dentist|dental|tooth|teeth/i, 'tooth'], [/eye (?:check|test|doctor)/i, 'eye'], [/blood|thyroid|vitamin/i, 'testtube'], [/injection|vaccine/i, 'syringe'], [/doctor|ecg|x-ray|ultrasound/i, 'stethoscope'], [/hammer|cement|pipe\b|drill/i, 'hammer'], [/switch|wire\b|electric/i, 'plug'], [/door lock|padlock/i, 'lock'], [/pencil|geometry|pen\b|stationery/i, 'pencil'], [/notebook|textbook/i, 'book'], [/blouse|stitch|alteration/i, 'needle'],
  [/petrol|diesel|\bcng\b/i, 'fuel'], [/car wash/i, 'carwash'], [/taxi|\bcab\b/i, 'taxi'], [/\bbus\b/i, 'bus'], [/airport|flight/i, 'plane'], [/parcel|courier/i, 'box'], [/ticket|entry fee/i, 'ticket'], [/swimming/i, 'swim'],
  [/filter coffee|coffee|cappuccino|latte|espresso|mocha|cocoa|hot chocolate/i, 'coffee'], [/chai|\btea\b|चाय/i, 'chai'], [/lassi|chaas|buttermilk|लस्सी|छाछ/i, 'lassi'], [/shake|smoothie|falooda/i, 'shake'],
  [/juice|soda|lemon(?! rice)|nimbu|mojito|sharbat|जूस/i, 'juice'], [/cold drink|cola|coke|pepsi|soft drink|water bottle/i, 'soda'], [/\bmilk\b|doodh|दूध/i, 'milk'],
  [/samosa|spring roll|kachori|pakoda|pakora|vada pav|bhaji|cutlet|समोसा|कचौड़ी/i, 'samosa'], [/sandwich|toast|\bwrap\b|\broll\b|frankie/i, 'sandwich'], [/burger/i, 'burger'], [/pizza/i, 'pizza'], [/fries|wedges|chips|corn/i, 'fries'],
  [/noodle|chowmein|chow mein|hakka|maggi|pasta|spaghetti|ramen|soup|shorba/i, 'noodles'], [/momo|dumpling|dim ?sum/i, 'momo'], [/thali|tiffin|combo|meal|थाली/i, 'thali'], [/biryani|rice|pulao|chawal|khichdi|poha|upma|बिरयानी|चावल/i, 'rice'],
  [/dosa|uttapam|cheela|डोसा/i, 'dosa'], [/idli|idly|vada|इडली/i, 'idli'], [/roti|naan|paratha|kulcha|chapati|puri|bhature|रोटी|पराठा/i, 'roti'], [/salad|raita/i, 'salad'], [/egg|omelet|anda|अंडा/i, 'egg'],
  [/chicken|mutton|lamb|चिकन/i, 'chicken'], [/fish|prawn|मछली/i, 'fish'], [/paneer|tikka|kebab|dal|curry|sev|sabzi|masala|rajma|chole\b|kadai|kofta|पनीर|दाल/i, 'curry'],
  [/cupcake|muffin/i, 'cupcake'], [/cake|pastry|केक/i, 'cake'], [/sundae/i, 'sundae'], [/ice ?cream|kulfi|scoop|cone|softy|आइसक्रीम/i, 'icecream'], [/laddoo|ladoo|laddu|rasgulla|gulab|jamun|peda|लड्डू/i, 'laddoo'], [/barfi|burfi|katli|soan|halwa|milk cake|बर्फी/i, 'barfi'],
  [/donut|doughnut/i, 'donut'], [/cookie|biscuit|namkeen/i, 'cookie'], [/bread|\bbuns?\b|croissant|pav|toast/i, 'bread'], [/mango|आम/i, 'mango'], [/apple|fruit|banana|grape|orange|फल/i, 'fruit'], [/vegetable|carrot|tomato|potato|onion|सब्जी/i, 'vegetables'],
  [/nail|manicure|pedicure/i, 'nails'], [/facial|\bspa\b|massage|clean ?up|bleach|wax/i, 'facial'], [/colour(?! print)|color(?! print)|blow|straight|styling|keratin/i, 'dryer'], [/hair ?cut|beard|shave|trim|threading/i, 'scissors'], [/shirt|wash|iron|dry ?clean|laundry|saree|suit|laundry|trouser|blanket/i, 'shirt'],
  [/screen|battery|phone|mobile|charger|repair/i, 'phone'], [/gym|month|yoga|training|membership/i, 'dumbbell'], [/photo|passport|print/i, 'camera'], [/gift|hamper/i, 'gift'],
];
/** Latin words must begin where a word begins ("Classic" is not lassi); Hindi words match anywhere. */
const RULES: Array<[RegExp, string]> = WORDS.map(([words, art]) => [new RegExp(words.source.split('|').map((word) => (/^[a-z]/i.test(word) ? `\\b${word}` : word)).join('|'), 'i'), art]);
export const guessArt = (name: string): string => { const found = RULES.find(([words]) => words.test(name)); return found ? `art:${found[1]}` : ''; };
