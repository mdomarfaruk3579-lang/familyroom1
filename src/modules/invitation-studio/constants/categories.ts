import { CardSizePreset, FontPairing, InvitationCategory } from '../types';

/**
 * All 24 requested event categories for Invitation Studio.
 * Ready for Phase 2 Template Library filtering & Firestore seeding.
 */
export const INVITATION_CATEGORIES: InvitationCategory[] = [
  { id: 'wedding', slug: 'wedding-invitation', nameEn: 'Wedding Invitation', nameBn: 'বিয়ের আমন্ত্রণ', group: 'wedding', accentColor: '#9E3A47' },
  { id: 'bengali-wedding', slug: 'bengali-wedding', nameEn: 'Bengali Wedding', nameBn: 'বাঙালি বিবাহ', group: 'wedding', accentColor: '#B43E2D' },
  { id: 'nikah', slug: 'nikah', nameEn: 'Nikah', nameBn: 'নিকাহ ও আকদ', group: 'religious', accentColor: '#0E5D68' },
  { id: 'holud', slug: 'holud', nameEn: 'Holud', nameBn: 'গায়ে হলুদ', group: 'wedding', accentColor: '#C48A18' },
  { id: 'mehendi', slug: 'mehendi', nameEn: 'Mehendi', nameBn: 'মেহেদি সন্ধ্যা', group: 'wedding', accentColor: '#1E6B52' },
  { id: 'engagement', slug: 'engagement', nameEn: 'Engagement', nameBn: 'বাগদান', group: 'wedding', accentColor: '#8B5A6B' },
  { id: 'save-the-date', slug: 'save-the-date', nameEn: 'Save the Date', nameBn: 'তারিখ সংরক্ষণ', group: 'wedding', accentColor: '#5B6472' },
  { id: 'birthday', slug: 'birthday', nameEn: 'Birthday', nameBn: 'জন্মদিন', group: 'celebration', accentColor: '#0F223A' },
  { id: 'kids-birthday', slug: 'kids-birthday', nameEn: 'Kids Birthday', nameBn: 'শিশুদের জন্মদিন', group: 'celebration', accentColor: '#D97706' },
  { id: 'anniversary', slug: 'anniversary', nameEn: 'Anniversary', nameBn: 'বিবাহবার্ষিকী', group: 'family', accentColor: '#0F5132' },
  { id: 'baby-shower', slug: 'baby-shower', nameEn: 'Baby Shower', nameBn: 'বেবি শাওয়ার', group: 'family', accentColor: '#6D83A1' },
  { id: 'aqiqah', slug: 'aqiqah', nameEn: 'Aqiqah', nameBn: 'আকিকা', group: 'religious', accentColor: '#1A5E63' },
  { id: 'graduation', slug: 'graduation', nameEn: 'Graduation', nameBn: 'সমাবর্তন', group: 'celebration', accentColor: '#1F2A44' },
  { id: 'corporate', slug: 'corporate-invitation', nameEn: 'Corporate Invitation', nameBn: 'কর্পোরেট আমন্ত্রণ', group: 'professional', accentColor: '#1E293B' },
  { id: 'business', slug: 'business-events', nameEn: 'Business Events', nameBn: 'ব্যবসায়িক অনুষ্ঠান', group: 'professional', accentColor: '#334155' },
  { id: 'housewarming', slug: 'housewarming', nameEn: 'Housewarming', nameBn: 'গৃহপ্রবেশ', group: 'family', accentColor: '#7C5338' },
  { id: 'farewell', slug: 'farewell', nameEn: 'Farewell', nameBn: 'বিদায় সংবর্ধনা', group: 'celebration', accentColor: '#4A5568' },
  { id: 'party', slug: 'party-invitation', nameEn: 'Party Invitation', nameBn: 'পার্টি আমন্ত্রণ', group: 'celebration', accentColor: '#7A3E65' },
  { id: 'religious', slug: 'religious-celebrations', nameEn: 'Religious Celebrations', nameBn: 'ধর্মীয় অনুষ্ঠান', group: 'religious', accentColor: '#1D5B4C' },
  { id: 'eid', slug: 'eid-invitation', nameEn: 'Eid Invitation', nameBn: 'ঈদ আমন্ত্রণ', group: 'religious', accentColor: '#0B5345' },
  { id: 'ramadan', slug: 'ramadan-invitation', nameEn: 'Ramadan Invitation', nameBn: 'ইফতার ও রমজান', group: 'religious', accentColor: '#1B4353' },
  { id: 'new-year', slug: 'new-year', nameEn: 'New Year', nameBn: 'নববর্ষ', group: 'celebration', accentColor: '#9F2B2B' },
  { id: 'family-gathering', slug: 'family-gathering', nameEn: 'Family Gathering', nameBn: 'পারিবারিক মিলনমেলা', group: 'family', accentColor: '#0E7C86' },
  { id: 'custom', slug: 'custom-invitation', nameEn: 'Custom Invitation', nameBn: 'কাস্টম আমন্ত্রণ', group: 'celebration', accentColor: '#475569' },
];

export const CARD_SIZE_PRESETS: CardSizePreset[] = [
  { id: '5x7', labelEn: '5 × 7 in', labelBn: '৫ × ৭ ইঞ্চি', widthIn: 5, heightIn: 7, ratioLabel: 'Classic Portrait' },
  { id: '4x6', labelEn: '4 × 6 in', labelBn: '৪ × ৬ ইঞ্চি', widthIn: 4, heightIn: 6, ratioLabel: 'Postcard' },
  { id: 'a5', labelEn: 'A5', labelBn: 'A5', widthIn: 5.83, heightIn: 8.27, ratioLabel: 'Editorial Sheet' },
  { id: 'a4', labelEn: 'A4', labelBn: 'A4', widthIn: 8.27, heightIn: 11.69, ratioLabel: 'Full Print' },
  { id: 'square', labelEn: 'Square', labelBn: 'বর্গাকার', widthIn: 6, heightIn: 6, ratioLabel: '1 : 1 Social' },
  { id: 'custom', labelEn: 'Custom', labelBn: 'কাস্টম মাপ', widthIn: 5, heightIn: 7, ratioLabel: 'Flexible' },
];

/**
 * Curated premium bilingual font pairings reusing Family Room's loaded fonts.
 * Zero global CSS changes required.
 */
export const PREMIUM_FONT_PAIRINGS: FontPairing[] = [
  {
    id: 'royal-serif',
    nameEn: 'Royal Heritage',
    nameBn: 'রাজকীয় ঐতিহ্য',
    headingFont: "'Cormorant Garamond', 'Noto Serif Bengali', serif",
    bodyFont: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
    bengaliFont: "'Noto Serif Bengali', serif",
    sampleHeadingEn: 'Together With Their Families',
    sampleHeadingBn: 'সাদর আমন্ত্রণ ও শুভেচ্ছা',
    sampleBodyBn: 'আপনার উপস্থিতি আমাদের আনন্দকে আরও পূর্ণ করবে।',
  },
  {
    id: 'editorial-gold',
    nameEn: 'Editorial Atelier',
    nameBn: 'এডিটোরিয়াল ক্লাসিক',
    headingFont: "'Playfair Display', 'Noto Serif Bengali', serif",
    bodyFont: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
    bengaliFont: "'Hind Siliguri', sans-serif",
    sampleHeadingEn: 'Celebrate a Milestone',
    sampleHeadingBn: 'শুভ জন্মদিনের আনন্দঘন সন্ধ্যা',
    sampleBodyBn: 'পরিবারের সবার সাথে এক অনন্য স্মৃতির সন্ধ্যায়।',
  },
  {
    id: 'cinzel-ceremony',
    nameEn: 'Ceremonial Minimal',
    nameBn: 'আভিজাত্যের ছোঁয়া',
    headingFont: "'Cinzel', 'Noto Serif Bengali', serif",
    bodyFont: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
    bengaliFont: "'Noto Serif Bengali', serif",
    sampleHeadingEn: 'Save The Date',
    sampleHeadingBn: 'পবিত্র আকদ ও দোয়া মাহফিল',
    sampleBodyBn: 'বরকতময় এই আয়োজনে আপনাদের দোয়া একান্ত কাম্য।',
  },
];
