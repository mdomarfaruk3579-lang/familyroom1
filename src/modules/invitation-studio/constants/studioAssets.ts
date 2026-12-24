import { CardShapeKind, DigitalAnimationStyle } from '../types';

export interface StudioFontOption {
  id: string;
  label: string;
  family: string;
  weight?: number;
  style?: 'normal' | 'italic';
  letterSpacing?: number;
  sample: string;
  lang: 'bn' | 'en';
  category: 'serif' | 'sans' | 'script' | 'display';
}

export interface StudioTextureOption {
  id: string;
  labelBn: string;
  labelEn: string;
  baseColor: string;
  cssBackground: string;
  previewSwatch: string;
}

export interface StudioShapeOption {
  kind: CardShapeKind;
  labelBn: string;
  labelEn: string;
  category: 'love' | 'frames' | 'cultural' | 'celebration' | 'dividers';
  defaultW: number;
  defaultH: number;
}

export interface EnvelopePreset {
  id: string;
  labelBn: string;
  labelEn: string;
  color: string;
  flapColor: string;
  accent: string;
  sealColor: string;
  textColor: string;
}

export interface AnimationPreset {
  id: DigitalAnimationStyle;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
}

// Inject extended Google Fonts ONLY when Invitation Studio or /invite/:slug mounts
let fontsInjected = false;
export function loadStudioFonts(): void {
  if (typeof document === 'undefined' || fontsInjected) return;
  const existing = document.getElementById('studio-extended-fonts');
  if (existing) {
    fontsInjected = true;
    return;
  }
  const link = document.createElement('link');
  link.id = 'studio-extended-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?' +
    // Verified Google Fonts Bengali families (10 families -> styled across 22 curated presets)
    'family=Alkatra:wght@400;600;700&' +
    'family=Anek+Bangla:wght@400;500;600;700&' +
    'family=Atma:wght@400;500;600;700&' +
    'family=Baloo+Da+2:wght@400;500;600;700;800&' +
    'family=Galada&' +
    'family=Hind+Siliguri:wght@300;400;500;600;700&' +
    'family=Mina:wght@400;700&' +
    'family=Noto+Sans+Bengali:wght@300;400;500;600;700;800&' +
    'family=Noto+Serif+Bengali:wght@400;500;600;700;800&' +
    'family=Tiro+Bangla:ital@0;1&' +
    // Verified Google Fonts English families (24 premium editorial, serif, script & sans)
    'family=Alex+Brush&' +
    'family=Allura&' +
    'family=Bodoni+Moda:ital,wght@0,400;0,600;0,700;1,400&' +
    'family=Cinzel+Decorative:wght@400;700&' +
    'family=Cinzel:wght@400;600;700&' +
    'family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&' +
    'family=Dancing+Script:wght@500;700&' +
    'family=DM+Sans:wght@400;500;700&' +
    'family=DM+Serif+Display:ital@0;1&' +
    'family=EB+Garamond:ital,wght@0,400;0,600;1,400&' +
    'family=Fraunces:ital,wght@0,400;0,600;0,700;1,400&' +
    'family=Great+Vibes&' +
    'family=Josefin+Sans:wght@400;600;700&' +
    'family=Jost:wght@400;500;600;700&' +
    'family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&' +
    'family=Lora:ital,wght@0,400;0,600;0,700;1,400&' +
    'family=Merriweather:ital,wght@0,400;0,700;1,400&' +
    'family=Montserrat:wght@400;500;600;700&' +
    'family=Parisienne&' +
    'family=Pinyon+Script&' +
    'family=Prata&' +
    'family=Raleway:wght@400;500;600;700&' +
    'family=Sacramento&' +
    'family=Tangerine:wght@400;700&' +
    'display=swap';
  document.head.appendChild(link);
  fontsInjected = true;
}

// 22 Distinct Bengali Premium Typography Styles
export const BENGALI_FONTS: StudioFontOption[] = [
  { id: 'bn-noto-serif-bold', label: 'নোতো সেরিফ রয়্যাল', family: "'Noto Serif Bengali', serif", weight: 700, sample: 'শুভ বিবাহ', lang: 'bn', category: 'serif' },
  { id: 'bn-noto-serif-reg', label: 'নোতো সেরিফ ক্লাসিক', family: "'Noto Serif Bengali', serif", weight: 400, sample: 'আন্তরিক আমন্ত্রণ', lang: 'bn', category: 'serif' },
  { id: 'bn-tiro-reg', label: 'তিরো বাংলা সাহিত্য', family: "'Tiro Bangla', serif", weight: 400, sample: 'সাদর আমন্ত্রণ', lang: 'bn', category: 'serif' },
  { id: 'bn-tiro-italic', label: 'তিরো ইতালিক কাব্য', family: "'Tiro Bangla', serif", weight: 400, style: 'italic', sample: 'ভালোবাসার বন্ধন', lang: 'bn', category: 'script' },
  { id: 'bn-galada', label: 'গালাদা ক্যালিগ্রাফি', family: "'Galada', cursive", weight: 400, sample: 'শুভ পরিণয়', lang: 'bn', category: 'script' },
  { id: 'bn-atma-light', label: 'আত্মা হ্যান্ডরাইটিং', family: "'Atma', cursive", weight: 500, sample: 'মিষ্টি নিমন্ত্রণ', lang: 'bn', category: 'script' },
  { id: 'bn-atma-bold', label: 'আত্মা ফেস্টিভ বোল্ড', family: "'Atma', cursive", weight: 700, sample: 'আনন্দ উৎসব', lang: 'bn', category: 'display' },
  { id: 'bn-alkatra-reg', label: 'আলকাত্রা ডেকোরেটিভ', family: "'Alkatra', cursive", weight: 400, sample: 'রাজকীয় আমন্ত্রণ', lang: 'bn', category: 'display' },
  { id: 'bn-alkatra-bold', label: 'আলকাত্রা হেরিটেজ', family: "'Alkatra', cursive", weight: 700, sample: 'বরণ অনুষ্ঠান', lang: 'bn', category: 'display' },
  { id: 'bn-baloo-semi', label: 'বালু দা ২ মডার্ন', family: "'Baloo Da 2', cursive", weight: 600, sample: 'জন্মদিনের শুভেচ্ছা', lang: 'bn', category: 'display' },
  { id: 'bn-baloo-extra', label: 'বালু দা ২ পোস্টার', family: "'Baloo Da 2', cursive", weight: 800, sample: 'উৎসবে আসুন', lang: 'bn', category: 'display' },
  { id: 'bn-hind-light', label: 'হিন্দ শিলিগুড়ি লাইট', family: "'Hind Siliguri', sans-serif", weight: 300, sample: 'মিনিমাল কার্ড', lang: 'bn', category: 'sans' },
  { id: 'bn-hind-reg', label: 'হিন্দ শিলিগুড়ি ক্লিন', family: "'Hind Siliguri', sans-serif", weight: 400, sample: 'আপনার উপস্থিতি', lang: 'bn', category: 'sans' },
  { id: 'bn-hind-semi', label: 'হিন্দ শিলিগুড়ি সেমি', family: "'Hind Siliguri', sans-serif", weight: 600, sample: 'সময়সূচি ও স্থান', lang: 'bn', category: 'sans' },
  { id: 'bn-hind-bold', label: 'হিন্দ শিলিগুড়ি বোল্ড', family: "'Hind Siliguri', sans-serif", weight: 700, sample: 'বিশেষ আয়োজন', lang: 'bn', category: 'sans' },
  { id: 'bn-anek-med', label: 'অনেক বাংলা এডিটোরিয়াল', family: "'Anek Bangla', sans-serif", weight: 500, sample: 'পরিবারের মিলনমেলা', lang: 'bn', category: 'sans' },
  { id: 'bn-anek-bold', label: 'অনেক বাংলা হেডলাইন', family: "'Anek Bangla', sans-serif", weight: 700, sample: 'আমন্ত্রণপত্র', lang: 'bn', category: 'display' },
  { id: 'bn-mina-reg', label: 'মিনা স্টাইলিশ', family: "'Mina', sans-serif", weight: 400, sample: 'সুখবর ও শুভেচ্ছা', lang: 'bn', category: 'sans' },
  { id: 'bn-mina-bold', label: 'মিনা বোল্ড টাইটেল', family: "'Mina', sans-serif", weight: 700, sample: 'ওলিমা অনুষ্ঠান', lang: 'bn', category: 'display' },
  { id: 'bn-noto-sans-reg', label: 'নোতো সান্স মিনিমাল', family: "'Noto Sans Bengali', sans-serif", weight: 400, sample: 'স্নেহ ও ভালোবাসা', lang: 'bn', category: 'sans' },
  { id: 'bn-noto-sans-bold', label: 'নোতো সান্স বোল্ড', family: "'Noto Sans Bengali', sans-serif", weight: 700, sample: 'আকিকা অনুষ্ঠান', lang: 'bn', category: 'sans' },
  { id: 'bn-noto-serif-wide', label: 'নোতো সেরিফ ওয়াইড', family: "'Noto Serif Bengali', serif", weight: 600, letterSpacing: 0.08, sample: 'স্মরণীয় সন্ধ্যা', lang: 'bn', category: 'serif' },
];

// 24 Distinct Real Google Fonts English Families
export const ENGLISH_FONTS: StudioFontOption[] = [
  { id: 'en-playfair', label: 'Playfair Display', family: "'Playfair Display', serif", weight: 700, sample: 'Save the Date', lang: 'en', category: 'serif' },
  { id: 'en-cormorant', label: 'Cormorant Garamond', family: "'Cormorant Garamond', serif", weight: 600, sample: 'Wedding Invitation', lang: 'en', category: 'serif' },
  { id: 'en-cinzel', label: 'Cinzel Royal', family: "'Cinzel', serif", weight: 600, sample: 'ROYAL CELEBRATION', lang: 'en', category: 'serif' },
  { id: 'en-cinzel-dec', label: 'Cinzel Decorative', family: "'Cinzel Decorative', serif", weight: 700, sample: 'Grand Gala', lang: 'en', category: 'display' },
  { id: 'en-bodoni', label: 'Bodoni Moda', family: "'Bodoni Moda', serif", weight: 600, sample: 'Editorial Love', lang: 'en', category: 'serif' },
  { id: 'en-fraunces', label: 'Fraunces', family: "'Fraunces', serif", weight: 600, sample: 'Warm Wishes', lang: 'en', category: 'serif' },
  { id: 'en-baskerville', label: 'Libre Baskerville', family: "'Libre Baskerville', serif", weight: 400, sample: 'Forever & Always', lang: 'en', category: 'serif' },
  { id: 'en-lora', label: 'Lora Italic', family: "'Lora', serif", weight: 400, style: 'italic', sample: 'Join our joy', lang: 'en', category: 'serif' },
  { id: 'en-merriweather', label: 'Merriweather', family: "'Merriweather', serif", weight: 700, sample: 'Family Reunion', lang: 'en', category: 'serif' },
  { id: 'en-eb-garamond', label: 'EB Garamond', family: "'EB Garamond', serif", weight: 600, sample: 'Classic Grace', lang: 'en', category: 'serif' },
  { id: 'en-dm-serif', label: 'DM Serif Display', family: "'DM Serif Display', serif", weight: 400, sample: 'Modern Elegance', lang: 'en', category: 'display' },
  { id: 'en-prata', label: 'Prata', family: "'Prata', serif", weight: 400, sample: 'Pure Serenity', lang: 'en', category: 'serif' },
  { id: 'en-great-vibes', label: 'Great Vibes', family: "'Great Vibes', cursive", weight: 400, sample: 'Ayesha & Karim', lang: 'en', category: 'script' },
  { id: 'en-alex-brush', label: 'Alex Brush', family: "'Alex Brush', cursive", weight: 400, sample: 'Together Forever', lang: 'en', category: 'script' },
  { id: 'en-allura', label: 'Allura', family: "'Allura', cursive", weight: 400, sample: 'With Love', lang: 'en', category: 'script' },
  { id: 'en-dancing', label: 'Dancing Script', family: "'Dancing Script', cursive", weight: 700, sample: 'Celebrate With Us', lang: 'en', category: 'script' },
  { id: 'en-parisienne', label: 'Parisienne', family: "'Parisienne', cursive", weight: 400, sample: 'Evening Soirée', lang: 'en', category: 'script' },
  { id: 'en-sacramento', label: 'Sacramento', family: "'Sacramento', cursive", weight: 400, sample: 'Forever Yours', lang: 'en', category: 'script' },
  { id: 'en-tangerine', label: 'Tangerine', family: "'Tangerine', cursive", weight: 700, sample: 'Nikah Mubarak', lang: 'en', category: 'script' },
  { id: 'en-pinyon', label: 'Pinyon Script', family: "'Pinyon Script', cursive", weight: 400, sample: 'Invitation', lang: 'en', category: 'script' },
  { id: 'en-jakarta', label: 'Plus Jakarta Sans', family: "'Plus Jakarta Sans', sans-serif", weight: 600, sample: 'MODERN EVENT', lang: 'en', category: 'sans' },
  { id: 'en-montserrat', label: 'Montserrat', family: "'Montserrat', sans-serif", weight: 600, letterSpacing: 0.14, sample: 'SAVE THE DATE', lang: 'en', category: 'sans' },
  { id: 'en-josefin', label: 'Josefin Sans', family: "'Josefin Sans', sans-serif", weight: 600, sample: 'MINIMAL STYLE', lang: 'en', category: 'sans' },
  { id: 'en-jost', label: 'Jost', family: "'Jost', sans-serif", weight: 500, sample: 'Timeless Moment', lang: 'en', category: 'sans' },
];

export const ALL_STUDIO_FONTS: StudioFontOption[] = [...BENGALI_FONTS, ...ENGLISH_FONTS];

// 38 Categorized Vector Shapes (Love/Hearts, Frames, Cultural/Floral, Celebration, Dividers)
export const STUDIO_SHAPES: StudioShapeOption[] = [
  // Love & Hearts (7)
  { kind: 'heart', labelBn: 'হার্ট', labelEn: 'Heart', category: 'love', defaultW: 18, defaultH: 14 },
  { kind: 'double-heart', labelBn: 'ডাবল হার্ট', labelEn: 'Double Heart', category: 'love', defaultW: 22, defaultH: 16 },
  { kind: 'heart-outline', labelBn: 'আউটলাইন হার্ট', labelEn: 'Outline Heart', category: 'love', defaultW: 20, defaultH: 16 },
  { kind: 'heart-arrow', labelBn: 'তীরবিদ্ধ লাভ', labelEn: 'Cupid Heart', category: 'love', defaultW: 24, defaultH: 16 },
  { kind: 'heart-wreath', labelBn: 'হার্ট রীথ', labelEn: 'Heart Wreath', category: 'love', defaultW: 40, defaultH: 30 },
  { kind: 'ring-pair', labelBn: 'বিয়ের আংটি', labelEn: 'Wedding Rings', category: 'love', defaultW: 24, defaultH: 14 },
  { kind: 'infinity-love', labelBn: 'ইনফিনিটি লাভ', labelEn: 'Infinity Love', category: 'love', defaultW: 26, defaultH: 12 },

  // Frames (9)
  { kind: 'arch-frame', labelBn: 'আর্চ ফ্রেম', labelEn: 'Arch Frame', category: 'frames', defaultW: 84, defaultH: 88 },
  { kind: 'mughal-arch', labelBn: 'মুঘল আর্চ', labelEn: 'Mughal Arch', category: 'frames', defaultW: 84, defaultH: 88 },
  { kind: 'rect-frame', labelBn: 'ডাবল বর্ডার', labelEn: 'Double Frame', category: 'frames', defaultW: 88, defaultH: 90 },
  { kind: 'oval-frame', labelBn: 'ওভাল ফ্রেম', labelEn: 'Oval Frame', category: 'frames', defaultW: 82, defaultH: 86 },
  { kind: 'circle-frame', labelBn: 'বৃত্ত ফ্রেম', labelEn: 'Circle Frame', category: 'frames', defaultW: 60, defaultH: 46 },
  { kind: 'diamond-frame', labelBn: 'ডায়মন্ড ফ্রেম', labelEn: 'Diamond Frame', category: 'frames', defaultW: 86, defaultH: 88 },
  { kind: 'scalloped-frame', labelBn: 'স্ক্যালপ ফ্রেম', labelEn: 'Scallop Frame', category: 'frames', defaultW: 84, defaultH: 84 },
  { kind: 'hexagon', labelBn: 'হেক্সাগন', labelEn: 'Hexagon', category: 'frames', defaultW: 46, defaultH: 36 },
  { kind: 'ticket-frame', labelBn: 'টিকেট ফ্রেম', labelEn: 'Ticket Frame', category: 'frames', defaultW: 76, defaultH: 34 },

  // Floral & Cultural (10)
  { kind: 'alpona-rosette', labelBn: 'আলপনা রোজেট', labelEn: 'Alpona', category: 'cultural', defaultW: 26, defaultH: 20 },
  { kind: 'mandala', labelBn: 'ম্যান্ডালা', labelEn: 'Mandala', category: 'cultural', defaultW: 36, defaultH: 28 },
  { kind: 'floral-wreath', labelBn: 'ফুলের মালা', labelEn: 'Floral Wreath', category: 'cultural', defaultW: 44, defaultH: 34 },
  { kind: 'lotus', labelBn: 'পদ্ম ফুল', labelEn: 'Lotus', category: 'cultural', defaultW: 26, defaultH: 18 },
  { kind: 'crescent', labelBn: 'চাঁদ ও তারা', labelEn: 'Crescent', category: 'cultural', defaultW: 18, defaultH: 14 },
  { kind: 'mosque-dome', labelBn: 'মসজিদ গম্বুজ', labelEn: 'Mosque Dome', category: 'cultural', defaultW: 30, defaultH: 22 },
  { kind: 'leaf-sprig', labelBn: 'পাতার শাখা', labelEn: 'Leaf Sprig', category: 'cultural', defaultW: 28, defaultH: 18 },
  { kind: 'butterfly', labelBn: 'প্রজাপতি', labelEn: 'Butterfly', category: 'cultural', defaultW: 22, defaultH: 16 },
  { kind: 'corner-flourish', labelBn: 'কর্নার ডিজাইন', labelEn: 'Corner Flourish', category: 'cultural', defaultW: 24, defaultH: 18 },
  { kind: 'octagon', labelBn: 'ইসলামিক অষ্টভুজ', labelEn: 'Octagram', category: 'cultural', defaultW: 28, defaultH: 22 },

  // Celebration & Accents (8)
  { kind: 'crown', labelBn: 'মুকুট', labelEn: 'Crown', category: 'celebration', defaultW: 22, defaultH: 14 },
  { kind: 'wax-seal', labelBn: 'ওয়াক্স সিল', labelEn: 'Wax Seal', category: 'celebration', defaultW: 18, defaultH: 14 },
  { kind: 'ribbon-banner', labelBn: 'রিবন ব্যানার', labelEn: 'Ribbon', category: 'celebration', defaultW: 62, defaultH: 14 },
  { kind: 'bow', labelBn: 'রিবন বো', labelEn: 'Ribbon Bow', category: 'celebration', defaultW: 24, defaultH: 14 },
  { kind: 'sparkle-cluster', labelBn: 'স্পার্কলস', labelEn: 'Sparkles', category: 'celebration', defaultW: 22, defaultH: 16 },
  { kind: 'star', labelBn: 'তারা', labelEn: 'Star', category: 'celebration', defaultW: 16, defaultH: 13 },
  { kind: 'burst-star', labelBn: 'স্টারবার্স্ট', labelEn: 'Starburst', category: 'celebration', defaultW: 18, defaultH: 14 },
  { kind: 'gift-box', labelBn: 'উপহার বক্স', labelEn: 'Gift Box', category: 'celebration', defaultW: 18, defaultH: 16 },
  { kind: 'balloon', labelBn: 'বেলুন', labelEn: 'Balloon', category: 'celebration', defaultW: 16, defaultH: 22 },
  { kind: 'pill-tag', labelBn: 'ট্যাগ ব্যাজ', labelEn: 'Pill Badge', category: 'celebration', defaultW: 48, defaultH: 10 },
  { kind: 'circle', labelBn: 'বৃত্ত', labelEn: 'Circle', category: 'celebration', defaultW: 22, defaultH: 16 },

  // Dividers (3)
  { kind: 'divider', labelBn: 'ডায়মন্ড লাইন', labelEn: 'Diamond Line', category: 'dividers', defaultW: 60, defaultH: 5 },
  { kind: 'divider-heart', labelBn: 'হার্ট ডিভাইডার', labelEn: 'Heart Divider', category: 'dividers', defaultW: 62, defaultH: 6 },
  { kind: 'divider-ornate', labelBn: 'রয়্যাল ডিভাইডার', labelEn: 'Ornate Divider', category: 'dividers', defaultW: 68, defaultH: 8 },
];

// 16 Rich Seamless Textures & Luxury Backgrounds (CSS/SVG, zero broken external images!)
export const STUDIO_TEXTURES: StudioTextureOption[] = [
  {
    id: 'ivory-linen',
    labelBn: 'আইভরি লিনেন',
    labelEn: 'Ivory Linen',
    baseColor: '#FAF6F0',
    cssBackground:
      'repeating-linear-gradient(0deg, rgba(160,140,115,0.045) 0px, rgba(160,140,115,0.045) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(160,140,115,0.045) 0px, rgba(160,140,115,0.045) 1px, transparent 1px, transparent 4px), radial-gradient(circle at 50% 30%, #FFFDF9 0%, #F4ECE0 100%)',
    previewSwatch: '#F7F1E7',
  },
  {
    id: 'blush-watercolor',
    labelBn: 'ব্লাশ ওয়াটারকালার',
    labelEn: 'Blush Wash',
    baseColor: '#FCEEF1',
    cssBackground:
      'radial-gradient(circle at 18% 18%, rgba(235,163,184,0.42) 0%, transparent 48%), radial-gradient(circle at 82% 80%, rgba(244,205,175,0.45) 0%, transparent 50%), radial-gradient(circle at 60% 30%, rgba(255,255,255,0.8) 0%, transparent 40%), linear-gradient(155deg, #FFF7F8 0%, #F9E3E8 100%)',
    previewSwatch: '#F9E3E8',
  },
  {
    id: 'white-marble',
    labelBn: 'মার্বেল গোল্ড',
    labelEn: 'Pearl Marble',
    baseColor: '#F5F4F2',
    cssBackground:
      'linear-gradient(125deg, transparent 22%, rgba(196,174,132,0.18) 23%, transparent 25%), linear-gradient(112deg, transparent 58%, rgba(148,163,184,0.16) 59%, transparent 61%), linear-gradient(142deg, transparent 74%, rgba(196,174,132,0.14) 75%, transparent 76%), radial-gradient(circle at 30% 25%, #FFFFFF 0%, #ECEAE6 100%)',
    previewSwatch: '#EFECE8',
  },
  {
    id: 'emerald-velvet',
    labelBn: 'এমারেল্ড ভেলভেট',
    labelEn: 'Emerald Velvet',
    baseColor: '#0B3A31',
    cssBackground:
      'radial-gradient(circle at 50% 28%, rgba(34,139,115,0.38) 0%, transparent 55%), radial-gradient(circle at 15% 88%, rgba(202,163,87,0.16) 0%, transparent 45%), linear-gradient(155deg, #072620 0%, #0E453B 50%, #06211C 100%)',
    previewSwatch: '#0E453B',
  },
  {
    id: 'royal-maroon',
    labelBn: 'রয়্যাল মেরুন',
    labelEn: 'Royal Maroon',
    baseColor: '#4A1123',
    cssBackground:
      'radial-gradient(circle at 50% 26%, rgba(162,48,80,0.4) 0%, transparent 52%), radial-gradient(circle at 80% 88%, rgba(226,184,114,0.18) 0%, transparent 45%), linear-gradient(160deg, #2C0813 0%, #58152B 52%, #240610 100%)',
    previewSwatch: '#58152B',
  },
  {
    id: 'midnight-stardust',
    labelBn: 'মিডনাইট স্টার',
    labelEn: 'Stardust Navy',
    baseColor: '#091830',
    cssBackground:
      'radial-gradient(rgba(244,218,154,0.5) 1px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.32) 0.8px, transparent 1px), linear-gradient(165deg, #050E1E 0%, #0F254A 58%, #071429 100%)',
    previewSwatch: '#0F254A',
  },
  {
    id: 'gold-foil-glow',
    labelBn: 'গোল্ড শিমার',
    labelEn: 'Gold Shimmer',
    baseColor: '#F3E4C2',
    cssBackground:
      'repeating-linear-gradient(45deg, rgba(184,137,54,0.06) 0px, rgba(184,137,54,0.06) 2px, transparent 2px, transparent 12px), linear-gradient(145deg, #FFF9EB 0%, #F1DCAC 50%, #FAF1D8 100%)',
    previewSwatch: '#F1DCAC',
  },
  {
    id: 'sage-botanical',
    labelBn: 'সেজ বোটানিক্যাল',
    labelEn: 'Sage Mist',
    baseColor: '#E8F0E9',
    cssBackground:
      'radial-gradient(circle at 12% 18%, rgba(122,158,128,0.28) 0%, transparent 45%), radial-gradient(circle at 88% 85%, rgba(196,174,132,0.25) 0%, transparent 48%), linear-gradient(160deg, #F5FAF6 0%, #DFECE1 100%)',
    previewSwatch: '#DFECE1',
  },
  {
    id: 'mughal-jali',
    labelBn: 'মুঘল জালি',
    labelEn: 'Mughal Lattice',
    baseColor: '#FAF2E4',
    cssBackground:
      'radial-gradient(circle at center, transparent 42%, rgba(184,137,54,0.09) 43%, rgba(184,137,54,0.09) 46%, transparent 47%), linear-gradient(180deg, #FCF7ED 0%, #F3E6CE 100%)',
    previewSwatch: '#F3E6CE',
  },
  {
    id: 'lavender-dream',
    labelBn: 'ল্যাভেন্ডার ড্রীম',
    labelEn: 'Lavender Silk',
    baseColor: '#F2ECF8',
    cssBackground:
      'radial-gradient(circle at 20% 20%, rgba(167,139,250,0.26) 0%, transparent 48%), radial-gradient(circle at 80% 80%, rgba(244,114,182,0.2) 0%, transparent 48%), linear-gradient(160deg, #FAF7FD 0%, #EAE0F5 100%)',
    previewSwatch: '#EAE0F5',
  },
  {
    id: 'sunset-terracotta',
    labelBn: 'টেরাকোটা ওয়ার্ম',
    labelEn: 'Terracotta',
    baseColor: '#F8EAE0',
    cssBackground:
      'radial-gradient(circle at 80% 18%, rgba(217,119,87,0.28) 0%, transparent 48%), radial-gradient(circle at 20% 85%, rgba(235,180,120,0.3) 0%, transparent 50%), linear-gradient(160deg, #FDF6F0 0%, #F4DFD1 100%)',
    previewSwatch: '#F4DFD1',
  },
  {
    id: 'pastel-confetti',
    labelBn: 'কনফেটি পার্টি',
    labelEn: 'Soft Confetti',
    baseColor: '#FFFDF7',
    cssBackground:
      'radial-gradient(circle at 15% 20%, rgba(244,63,94,0.16) 2px, transparent 3px), radial-gradient(circle at 75% 15%, rgba(14,165,233,0.18) 2.5px, transparent 3.5px), radial-gradient(circle at 45% 78%, rgba(245,158,11,0.2) 2px, transparent 3px), linear-gradient(165deg, #FFFFFF 0%, #FFF7E8 100%)',
    previewSwatch: '#FFF7E8',
  },
  {
    id: 'obsidian-noir',
    labelBn: 'অবসিডিয়ান ব্ল্যাক',
    labelEn: 'Obsidian Noir',
    baseColor: '#121215',
    cssBackground:
      'radial-gradient(circle at 50% 25%, rgba(229,169,76,0.14) 0%, transparent 55%), linear-gradient(160deg, #1E1D1B 0%, #0E0E10 100%)',
    previewSwatch: '#161618',
  },
  {
    id: 'ocean-pearl',
    labelBn: 'ওশান পার্ল',
    labelEn: 'Ocean Pearl',
    baseColor: '#EAF5F8',
    cssBackground:
      'radial-gradient(circle at 18% 18%, rgba(14,124,134,0.22) 0%, transparent 48%), radial-gradient(circle at 82% 84%, rgba(56,189,248,0.18) 0%, transparent 48%), linear-gradient(160deg, #F6FCFD 0%, #D9EEF2 100%)',
    previewSwatch: '#D9EEF2',
  },
  {
    id: 'handmade-paper',
    labelBn: 'হ্যান্ডমেড পেপার',
    labelEn: 'Cotton Paper',
    baseColor: '#F6F1E7',
    cssBackground:
      'repeating-linear-gradient(135deg, rgba(120,100,76,0.03) 0px, rgba(120,100,76,0.03) 1px, transparent 1px, transparent 6px), radial-gradient(circle at 50% 50%, #FBF8F2 0%, #EDE3D2 100%)',
    previewSwatch: '#EDE3D2',
  },
  {
    id: 'editorial-grid',
    labelBn: 'এডিটোরিয়াল গ্রিড',
    labelEn: 'Editorial Grid',
    baseColor: '#F8FAFC',
    cssBackground:
      'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px), #FFFFFF',
    previewSwatch: '#F1F5F9',
  },
];

export const ENVELOPE_PRESETS: EnvelopePreset[] = [
  { id: 'champagne', labelBn: 'শ্যাম্পেইন', labelEn: 'Champagne', color: '#E8DCC8', flapColor: '#DDD0B8', accent: '#B8893A', sealColor: '#9E2A47', textColor: '#3B2F22' },
  { id: 'emerald', labelBn: 'এমারেল্ড', labelEn: 'Emerald', color: '#0F3D34', flapColor: '#0A2E27', accent: '#E5C682', sealColor: '#C8A15A', textColor: '#FFF7E4' },
  { id: 'maroon', labelBn: 'মেরুন', labelEn: 'Maroon', color: '#541528', flapColor: '#3F0E1D', accent: '#F0CFA0', sealColor: '#D4A85E', textColor: '#FFF5E8' },
  { id: 'navy', labelBn: 'নেভি গোল্ড', labelEn: 'Navy', color: '#0E2440', flapColor: '#09192E', accent: '#E8C99B', sealColor: '#C88A5B', textColor: '#FDF6E9' },
  { id: 'blush', labelBn: 'রোজ ব্লাশ', labelEn: 'Blush', color: '#F1D4DA', flapColor: '#E5C0C8', accent: '#9F3C5A', sealColor: '#9F3C5A', textColor: '#4A1F2D' },
  { id: 'sage', labelBn: 'সেজ গ্রিন', labelEn: 'Sage', color: '#6E8575', flapColor: '#5B7062', accent: '#F2E5CF', sealColor: '#C59B43', textColor: '#FFFFFF' },
  { id: 'obsidian', labelBn: 'ব্ল্যাক গোল্ড', labelEn: 'Obsidian', color: '#1A1A1D', flapColor: '#111113', accent: '#E5A94C', sealColor: '#E5A94C', textColor: '#F5EFE4' },
  { id: 'pearl', labelBn: 'পার্ল হোয়াইট', labelEn: 'Pearl', color: '#F3F1ED', flapColor: '#E6E2DA', accent: '#8E735B', sealColor: '#8E735B', textColor: '#2E261F' },
];

export const ANIMATION_PRESETS: AnimationPreset[] = [
  { id: 'royal-fade', labelBn: 'রয়্যাল ফেড', labelEn: 'Royal Fade', descBn: 'ধীর, অভিজাত ও মসৃণ প্রকাশ', descEn: 'Smooth, regal fade & lift' },
  { id: 'petal-float', labelBn: 'পাপড়ি ভাসান', labelEn: 'Petal Float', descBn: 'ভাসমান ফুলের পাপড়ির ছোঁয়া', descEn: 'Floating petals & soft drift' },
  { id: 'curtain-reveal', labelBn: 'কার্টেন রিভিল', labelEn: 'Curtain Reveal', descBn: 'রাজকীয় পর্দা খোলার অনুভূতি', descEn: 'Grand curtain unveil' },
  { id: 'sparkle-rise', labelBn: 'স্পার্কল রাইজ', labelEn: 'Sparkle Rise', descBn: 'সোনালি কণার উজ্জ্বল আবির্ভাব', descEn: 'Rising golden sparkles' },
  { id: 'editorial-slide', labelBn: 'এডিটোরিয়াল স্লাইড', labelEn: 'Editorial Slide', descBn: 'ম্যাগাজিনের মতো স্মার্ট ট্রানজিশন', descEn: 'Crisp magazine slide motion' },
  { id: 'candle-glow', labelBn: 'ক্যান্ডেল গ্লো', labelEn: 'Candle Glow', descBn: 'উষ্ণ আলোর কোমল ছোঁয়া', descEn: 'Warm ambient radiance' },
];
