import type { Collection, Product, ProductVariant } from '@/src/types/store';
import { getMonthlyRestockQuantity } from '@/src/data/monthlyDrops';

export const BRAND_NAME = 'ĞÌŤŤ';
export const LAB_NAME = 'The Bombay Lab';
export const CREATOR_NAME = LAB_NAME;
export const FREE_SHIPPING_THRESHOLD = 2999;
export const STANDARD_SHIPPING_FEE = 149;

export const PRODUCTS: Product[] = [
  {
    id: 'prod-malabar-mornings',
    handle: 'malabar-mornings',
    title: 'Malabar Mornings',
    subtitle: 'Green cardamom, bitter orange, smoked pepper',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Eau de Parfum · 20%',
    scentFamily: 'Spiced Citrus',
    audience: 'For Him',
    collections: ['for-him', 'spice-smoke', 'a-fresh-start'],
    origin: 'Wayanad, Kerala',
    longevity: '8–10 h',
    sillage: 'Moderate',
    season: 'All Seasons',
    description:
      'Crushed Wayanad cardamom and sun-warmed bitter orange peel lifted over Tellicherry black pepper and dry Malabar teak.',
    story:
      'Composed as a tribute to dawn mist over the Western Ghats, where spice estates wake before the coastal breeze reaches the verandah. Bright citrus recedes gently into dry roasted spice and quiet skin-close cedar.',
    notes: {
      top: ['Bitter Orange', 'Bergamot Zest', 'Pink Pepper'],
      heart: ['Wayanad Green Cardamom', 'Tellicherry Black Pepper', 'Coriander Seed'],
      base: ['Dry Teakwood', 'White Vetiver', 'Ambrette Musk'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Citral, Eugenol, Geraniol.',
    imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
    imageAlt: 'GITT Malabar Mornings Eau de Parfum bottle on travertine with cardamom and peppercorns',
    featured: true,
    isNew: true,
    releaseOrder: 1,
    edition: 'classic',
    variants: [
      { id: 'mm-30', size: '30 ml', sku: 'ZT-MM-30', price: 1399, inventoryQty: 24 },
      { id: 'mm-50', size: '50 ml', sku: 'ZT-MM-50', price: 1999, compareAtPrice: 2399, inventoryQty: 19 },
      { id: 'mm-100', size: '100 ml', sku: 'ZT-MM-100', price: 3299, inventoryQty: 11 },
    ],
  },
  {
    id: 'prod-sunsets-pondicherry',
    handle: 'sunsets-pondicherry',
    title: 'Sunsets in Pondicherry',
    subtitle: 'Neroli blossom, ochre amber, salted vanilla',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Eau de Parfum · 20%',
    scentFamily: 'Amber Floral',
    audience: 'For Her',
    collections: ['for-her', 'the-golden-hour', 'sacred-romance'],
    origin: 'White Town, Puducherry',
    longevity: '8–10 h',
    sillage: 'Moderate–High',
    season: 'Dusk & Warm Evenings',
    description:
      'Late-afternoon sea salt meeting warm neroli blossom, honeyed labdanum, and sunlit plaster walls turning deep ochre.',
    story:
      'Inspired by the quiet hour along Promenade lanes when bougainvillea shadows lengthen against French-Tamil courtyards. Luminous orange blossom softens into amber resin and dry salted vanilla.',
    notes: {
      top: ['Coastal Mandarin', 'Sea Salt Air', 'Petitgrain'],
      heart: ['Neroli Blossom', 'Frangipani', 'Saffron Thread'],
      base: ['Ochre Amber', 'Madagascar Vanilla Bean', 'Sandalwood'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Benzyl Salicylate, Linalool, Limonene, Coumarin.',
    imageUrl: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
    imageAlt: 'GITT Sunsets in Pondicherry Eau de Parfum bottle on ochre ledge in golden light',
    featured: true,
    isNew: true,
    releaseOrder: 2,
    edition: 'classic',
    variants: [
      { id: 'sp-30', size: '30 ml', sku: 'ZT-SP-30', price: 1399, inventoryQty: 28 },
      { id: 'sp-50', size: '50 ml', sku: 'ZT-SP-50', price: 1999, compareAtPrice: 2399, inventoryQty: 16 },
      { id: 'sp-100', size: '100 ml', sku: 'ZT-SP-100', price: 3299, inventoryQty: 9 },
    ],
  },
  {
    id: 'prod-winds-ladakh',
    handle: 'winds-of-ladakh',
    title: 'Winds of Ladakh',
    subtitle: 'Wild juniper, cold mineral slate, white cedar',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Eau de Parfum · 20%',
    scentFamily: 'Mineral Woody',
    audience: 'For Him',
    collections: ['for-him', 'high-ground', 'mountain-meets-river'],
    origin: 'Leh Valley, Ladakh',
    longevity: '9–11 h',
    sillage: 'Crisp & Linear',
    season: 'Daytime & High Heat',
    description:
      'Thin high-altitude air bottled with crushed juniper berry, wet slate stone, dry sagebrush, and Himalayan white cedar.',
    story:
      'A study in clarity and stillness above 3,500 metres. Crisp herbal juniper gives way to mineral stone coolness and clean cedarwood that stays composed from morning through dusk.',
    notes: {
      top: ['Wild Juniper Berry', 'Aldehydic Mountain Air', 'Elemi'],
      heart: ['Blue Sage', 'Mineral Slate Accord', 'Orris Root'],
      base: ['Himalayan White Cedar', 'Clear Ambergris Accord', 'Vetiver'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Limonene, Alpha-Isomethyl Ionone, Linalool.',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    imageAlt: 'GITT Winds of Ladakh Eau de Parfum bottle on Himalayan slate stone',
    featured: true,
    isNew: false,
    releaseOrder: 3,
    edition: 'classic',
    variants: [
      { id: 'wl-30', size: '30 ml', sku: 'ZT-WL-30', price: 1399, inventoryQty: 20 },
      { id: 'wl-50', size: '50 ml', sku: 'ZT-WL-50', price: 1999, inventoryQty: 22 },
      { id: 'wl-100', size: '100 ml', sku: 'ZT-WL-100', price: 3299, inventoryQty: 14 },
    ],
  },
  {
    id: 'prod-sundays-bandra',
    handle: 'sundays-in-bandra',
    title: 'Sundays in Bandra',
    subtitle: 'Sunlit linen, Madurai jasmine, white tea',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Eau de Parfum · 20%',
    scentFamily: 'Coastal Floral',
    audience: 'For Her',
    collections: ['for-her', 'a-fresh-start', 'the-golden-hour'],
    origin: 'Pali Hill, Mumbai',
    longevity: '7–9 h',
    sillage: 'Intimate–Moderate',
    season: 'Morning & Everyday',
    description:
      'Crisp cotton curtains catching Arabian Sea air, paired with sheer Madurai jasmine, white tea leaf, and soft cashmeran.',
    story:
      'Quiet coffee mornings beneath rain trees in Bandra West. Effortless, clean, and luminous without ever becoming sugary — designed for close conversation and unhurried Sundays.',
    notes: {
      top: ['White Tea', 'Yuzu Peel', 'Green Pear'],
      heart: ['Madurai Jasmine Sambac', 'Cotton Linen Accord', 'Neroli'],
      base: ['Soft Cashmeran', 'Blonde Cedar', 'Clean Skin Musk'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Linalool, Citronellol, Geraniol, Limonene.',
    imageUrl: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
    imageAlt: 'GITT Sundays in Bandra Eau de Parfum bottle on pale sandstone beside white linen',
    featured: true,
    isNew: true,
    releaseOrder: 4,
    edition: 'classic',
    variants: [
      { id: 'sb-30', size: '30 ml', sku: 'ZT-SB-30', price: 1399, inventoryQty: 30 },
      { id: 'sb-50', size: '50 ml', sku: 'ZT-SB-50', price: 1999, inventoryQty: 18 },
      { id: 'sb-100', size: '100 ml', sku: 'ZT-SB-100', price: 3299, inventoryQty: 12 },
    ],
  },
  {
    id: 'prod-echoes-ganga',
    handle: 'echoes-of-ganga',
    title: 'Echoes of Ganga',
    subtitle: 'Temple incense, Kannauj vetiver, damp sandstone',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Eau de Parfum · 22%',
    scentFamily: 'Incense Vetiver',
    audience: 'Unisex',
    collections: ['mountain-meets-river', 'sacred-romance', 'spice-smoke'],
    origin: 'Varanasi & Kannauj, UP',
    longevity: '10–12 h',
    sillage: 'Contemplative',
    season: 'Autumn, Winter & Dusk',
    description:
      'Thin plumes of frankincense rising over wet sandstone steps, grounded by earthy Kannauj khus vetiver and warm benzoin.',
    story:
      'Crafted from distilled heritage vetiver roots harvested in Kannauj alongside cold-resin frankincense and subtle saffron ash. Meditative, deeply textural, and unmistakably Indian.',
    notes: {
      top: ['Cold Frankincense', 'Crushed Marigold Stem', 'Cardamom Smoke'],
      heart: ['Wet Sandstone Accord', 'Kannauj Khus Vetiver', 'Black Tea'],
      base: ['Siam Benzoin', 'Aged Patchouli', 'Smoked Sandalwood'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Limonene, Eugenol, Isoeugenol, Coumarin.',
    imageUrl: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
    imageAlt: 'GITT Echoes of Ganga Eau de Parfum bottle on sandstone with curling incense smoke',
    featured: true,
    isNew: false,
    releaseOrder: 5,
    edition: 'classic',
    variants: [
      { id: 'eg-30', size: '30 ml', sku: 'ZT-EG-30', price: 1399, inventoryQty: 14 },
      { id: 'eg-50', size: '50 ml', sku: 'ZT-EG-50', price: 1999, inventoryQty: 11 },
      { id: 'eg-100', size: '100 ml', sku: 'ZT-EG-100', price: 3299, inventoryQty: 7 },
    ],
  },
  {
    id: 'prod-old-manali-lanes',
    handle: 'old-manali-lanes',
    title: 'Old Manali Lanes',
    subtitle: 'Deodar pine, toasted applewood, wool musk',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Eau de Parfum · 20%',
    scentFamily: 'Himalayan Cedar',
    audience: 'Unisex',
    collections: ['high-ground', 'mountain-meets-river', 'for-him'],
    origin: 'Kullu Valley, Himachal Pradesh',
    longevity: '9–10 h',
    sillage: 'Warm & Enveloping',
    season: 'Cool Evenings & Winter',
    description:
      'Rain-soaked deodar pine needles, dry hearth smoke, crisp orchard apple skin, and soft woollen warmth along winding timber lanes.',
    story:
      'Walking uphill past cedar cabins after an October shower as woodsmoke curls from stone chimneys. A comforting woody composition that feels lived-in from the first spray.',
    notes: {
      top: ['Deodar Pine Needle', 'Crisp Orchard Apple', 'Crushed Nutmeg'],
      heart: ['Toasted Applewood', 'Mountain Clove', 'Dry Moss'],
      base: ['Himalayan Cedarwood', 'Roasted Tonka', 'Warm Wool Musk'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Limonene, Coumarin, Linalool, Cinnamal.',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
    imageAlt: 'GITT Old Manali Lanes Eau de Parfum bottle on rain-damp cedarwood with deodar pine sprig and pine cone',
    featured: false,
    isNew: true,
    releaseOrder: 6,
    edition: 'classic',
    variants: [
      { id: 'om-30', size: '30 ml', sku: 'ZT-OM-30', price: 1399, inventoryQty: 18 },
      { id: 'om-50', size: '50 ml', sku: 'ZT-OM-50', price: 1999, inventoryQty: 15 },
      { id: 'om-100', size: '100 ml', sku: 'ZT-OM-100', price: 3299, inventoryQty: 8 },
    ],
  },
  {
    id: 'prod-mysore-noir',
    handle: 'mysore-noir',
    title: 'Mysore Noir',
    subtitle: 'Smoked agarwood, aged Mysore sandalwood, black saffron',
    vendor: BRAND_NAME,
    creator: CREATOR_NAME,
    concentration: 'Extrait de Parfum · 28%',
    scentFamily: 'Smoked Oud',
    audience: 'Unisex',
    collections: ['spice-smoke', 'sacred-romance', 'for-him', 'for-her'],
    origin: 'Mysuru, Karnataka',
    longevity: '12+ h',
    sillage: 'Bold & Magnetic',
    season: 'Evenings & Winter',
    description:
      'Our flagship Black Edition: velvety Mysore sandalwood lacquered with dark Assam oud, charred saffron, and supple suede.',
    story:
      'Macerated for twelve weeks in matte obsidian glass to preserve its darkest resinous facets. Mysore Noir balances smoky nocturnal intensity with a creamy, lingering sandalwood trail.',
    notes: {
      top: ['Black Saffron', 'Smoked Bergamot', 'Clove Bud'],
      heart: ['Assam Agarwood (Oud)', 'Dark Rose Absolute', 'Labdanum'],
      base: ['Aged Mysore Sandalwood', 'Black Leather Suede', 'Dark Amber'],
    },
    ingredients:
      'Alcohol Denat., Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Eugenol, Citronellol.',
    imageUrl: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
    imageAlt: 'GITT Mysore Noir Matte Black Edition Extrait de Parfum bottle on dark basalt stone',
    featured: true,
    isNew: true,
    releaseOrder: 7,
    edition: 'black',
    variants: [
      { id: 'mn-30', size: '30 ml', sku: 'ZT-MN-30', price: 1599, inventoryQty: 22 },
      { id: 'mn-50', size: '50 ml', sku: 'ZT-MN-50', price: 2299, compareAtPrice: 2799, inventoryQty: 16 },
      { id: 'mn-100', size: '100 ml', sku: 'ZT-MN-100', price: 3699, inventoryQty: 8 },
    ],
  },
];

export const COLLECTIONS: Collection[] = [
  {
    handle: 'for-him',
    title: 'For Him',
    subtitle: 'Structured woods & spice',
    description: 'Dry cardamom, high-altitude cedar, and mineral slate compositions tailored for quiet confidence.',
    mood: 'Composed & Grounded',
    accentTone: 'from-stone-950/85 via-stone-950/40 to-transparent',
    previewImage: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
  },
  {
    handle: 'for-her',
    title: 'For Her',
    subtitle: 'Luminous florals & skin amber',
    description: 'Sun-warmed neroli, Madurai jasmine, and sheer cotton musks crafted for effortless warmth.',
    mood: 'Radiant & Intimate',
    accentTone: 'from-stone-950/85 via-stone-950/35 to-transparent',
    previewImage: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
  },
  {
    handle: 'mountain-meets-river',
    title: 'Mountain Meets River',
    subtitle: 'Mineral air & sacred roots',
    description: 'From cold Himalayan juniper slopes down to misty sandstone ghats scented with vetiver.',
    mood: 'Elemental & Still',
    accentTone: 'from-stone-950/85 via-stone-950/35 to-transparent',
    previewImage: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
  },
  {
    handle: 'high-ground',
    title: 'High Ground',
    subtitle: 'Alpine cedar & crisp slate',
    description: 'High-altitude aromatics capturing thin mountain light, wild pine needles, and crushed stone.',
    mood: 'Crisp & Expansive',
    accentTone: 'from-stone-950/85 via-stone-950/35 to-transparent',
    previewImage: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
  },
  {
    handle: 'the-golden-hour',
    title: 'The Golden Hour',
    subtitle: 'Coastal warmth & soft dusk',
    description: 'Late sunlight lingering across ochre walls, sea-salted blossoms, and pale amber.',
    mood: 'Warm & Unhurried',
    accentTone: 'from-stone-950/85 via-stone-950/35 to-transparent',
    previewImage: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
  },
  {
    handle: 'a-fresh-start',
    title: 'A Fresh Start',
    subtitle: 'Morning citrus & white tea',
    description: 'Clear morning compositions made to open the day with bright peel, linen, and crushed spice.',
    mood: 'Bright & Clean',
    accentTone: 'from-stone-950/85 via-stone-950/35 to-transparent',
    previewImage: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
  },
  {
    handle: 'spice-smoke',
    title: 'Spice & Smoke',
    subtitle: 'Resins, oud & dark pepper',
    description: 'Nocturnal blends anchored in smoked Assam agarwood, Tellicherry pepper, and temple incense.',
    mood: 'Deep & Magnetic',
    accentTone: 'from-stone-950/90 via-stone-950/40 to-transparent',
    previewImage: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
  },
  {
    handle: 'sacred-romance',
    title: 'Sacred Romance',
    subtitle: 'Evening woods & saffron',
    description: 'Slow-burning amber, Mysore sandalwood, and dark rose crafted for close evenings.',
    mood: 'Velvet & Timeless',
    accentTone: 'from-stone-950/85 via-stone-950/40 to-transparent',
    previewImage: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
  },
];

export function formatPrice(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getDefaultVariant(product: Product): ProductVariant {
  return product.variants.find((v) => v.size === '50 ml') ?? product.variants[0];
}

export function getClassicProducts(): Product[] {
  return PRODUCTS.filter((p) => p.edition !== 'black');
}

export function getBlackEditionProduct(): Product | undefined {
  return PRODUCTS.find((p) => p.edition === 'black');
}

for (const product of PRODUCTS) {
  for (const variant of product.variants) {
    variant.inventoryQty += getMonthlyRestockQuantity(product.handle, variant.size);
  }
}
