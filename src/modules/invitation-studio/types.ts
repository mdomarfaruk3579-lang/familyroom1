export type StudioLanguage = 'bn' | 'en';

export type StudioTab =
  | 'overview'
  | 'card-designer'
  | 'digital-builder'
  | 'my-designs'
  | 'my-invitations'
  | 'templates'
  | 'favorites'
  | 'drafts'
  | 'published'
  | 'recently-edited'
  | 'settings'
  | 'admin-dashboard';

export type CardSizePresetId = '5x7' | '4x6' | 'a5' | 'a4' | 'square' | 'custom';

export interface CardSizePreset {
  id: CardSizePresetId;
  labelEn: string;
  labelBn: string;
  widthIn: number;
  heightIn: number;
  ratioLabel: string;
}

export interface InvitationCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  group: 'wedding' | 'family' | 'celebration' | 'religious' | 'professional';
  accentColor: string;
}

export interface FontPairing {
  id: string;
  nameEn: string;
  nameBn: string;
  headingFont: string;
  bodyFont: string;
  bengaliFont: string;
  sampleHeadingEn: string;
  sampleHeadingBn: string;
  sampleBodyBn: string;
}

export type ProjectStatus = 'draft' | 'published' | 'archived';

export interface InvitationTemplate {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  categoryId: string;
  kind: 'card' | 'digital';
  tier: 'free' | 'premium';
  isFeatured: boolean;
  popularity: number;
  previewBg: string;
  accentColor: string;
  fontPairingId: string;
  createdAt: string;
}

export type CardElementType = 'text' | 'shape' | 'image';

export type CardShapeKind =
  | 'arch-frame'
  | 'mughal-arch'
  | 'rect-frame'
  | 'alpona-rosette'
  | 'mandala'
  | 'crescent'
  | 'mosque-dome'
  | 'divider'
  | 'divider-heart'
  | 'divider-ornate'
  | 'diamond-frame'
  | 'oval-frame'
  | 'circle-frame'
  | 'scalloped-frame'
  | 'hexagon'
  | 'octagon'
  | 'ticket-frame'
  | 'circle'
  | 'star'
  | 'burst-star'
  | 'heart'
  | 'double-heart'
  | 'heart-outline'
  | 'heart-arrow'
  | 'heart-wreath'
  | 'ring-pair'
  | 'infinity-love'
  | 'floral-wreath'
  | 'lotus'
  | 'leaf-sprig'
  | 'butterfly'
  | 'corner-flourish'
  | 'crown'
  | 'wax-seal'
  | 'ribbon-banner'
  | 'bow'
  | 'sparkle-cluster'
  | 'gift-box'
  | 'balloon'
  | 'pill-tag';

export interface CardElement {
  id: string;
  type: CardElementType;
  label: string;
  /** Position in % of canvas width/height (center anchor) */
  x: number;
  y: number;
  /** Width in % of canvas width */
  width: number;
  /** Height in % of canvas height (used for shapes/images) */
  height: number;
  rotation: number;
  opacity: number;
  hidden?: boolean;
  locked?: boolean;
  // Text props
  text?: string;
  fontFamily?: string;
  fontSize?: number; // px at base canvas width
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number; // em
  lineHeight?: number;
  textShadow?: string;
  textStrokeWidth?: number;
  textStrokeColor?: string;
  textBgColor?: string;
  textPadding?: number;
  // Shape props
  shapeKind?: CardShapeKind;
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
  // Image props
  imageUrl?: string;
  borderRadius?: number;
}

export interface CardDesignData {
  backgroundColor: string;
  backgroundGradient?: string;
  backgroundImageUrl?: string;
  customWidthIn?: number;
  customHeightIn?: number;
  elements: CardElement[];
}

export interface DigitalScheduleItem {
  id: string;
  time: string;
  title: string;
  note?: string;
}

export type DigitalAnimationStyle =
  | 'royal-fade'
  | 'petal-float'
  | 'curtain-reveal'
  | 'sparkle-rise'
  | 'editorial-slide'
  | 'candle-glow';

export interface DigitalInvitationData {
  themeBg: string;
  themeSurface: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
  fontPairingId: string;
  layoutStyle: 'arch-floral' | 'crescent-islamic' | 'alpona-bengali' | 'editorial' | 'festive';
  animationStyle?: DigitalAnimationStyle;
  envelopeEnabled?: boolean;
  envelopeColor?: string;
  envelopeFlapColor?: string;
  envelopeAccent?: string;
  envelopeSealColor?: string;
  envelopeSealText?: string;
  envelopeTextColor?: string;
  envelopeMessage?: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  eventDateIso: string; // YYYY-MM-DDTHH:mm
  eventDateLabel: string;
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  story: string;
  hostLine: string;
  contactPhone: string;
  coverImageUrl?: string;
  rsvpEnabled: boolean;
  schedule: DigitalScheduleItem[];
}

export interface InvitationProject {
  id: string;
  ownerUid: string;
  ownerName?: string;
  ownerEmail?: string;
  title: string;
  kind: 'card' | 'digital';
  categoryId: string;
  templateId?: string;
  sizePreset: CardSizePresetId;
  status: ProjectStatus;
  shareSlug?: string;
  viewCount?: number;
  isFavorite: boolean;
  eventDate?: string;
  cardData?: CardDesignData;
  digitalData?: DigitalInvitationData;
  updatedAt: string;
  createdAt: string;
}

export interface InvitationRsvp {
  id: string;
  invitationId: string;
  invitationTitle?: string;
  shareSlug?: string;
  guestName: string;
  phone?: string;
  status: 'attending' | 'declined' | 'maybe';
  guestCount: number;
  message?: string;
  submittedAt: string;
}

export interface StudioOverviewStats {
  totalDesigns: number;
  totalInvitations: number;
  publishedCount: number;
  draftCount: number;
  favoriteCount: number;
  rsvpCount: number;
}

export interface StudioPreferences {
  defaultLang: StudioLanguage;
  defaultExportFormat: 'png' | 'jpg' | 'pdf';
  defaultExportScale: 2 | 3;
}
