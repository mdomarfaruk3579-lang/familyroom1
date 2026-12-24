import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Member } from '../../types';

export interface PosterThemeOption {
  id: string;
  label: string;
  swatch: string;
  accent: string;
}

export const BIRTHDAY_POSTER_THEMES: PosterThemeOption[] = [
  { id: 'midnight-gold', label: 'মিডনাইট গোল্ড', swatch: '#0C2544', accent: '#E8C99B' },
  { id: 'editorial-cream', label: 'এডিটোরিয়াল ক্রিম', swatch: '#F7F1E5', accent: '#B85D3B' },
  { id: 'royal-emerald', label: 'রয়্যাল এমারেল্ড', swatch: '#0B3A31', accent: '#DFBE7E' },
  { id: 'rose-quartz', label: 'রোজ কোয়ার্টজ', swatch: '#FCEEEF', accent: '#A6425E' },
  { id: 'obsidian-amber', label: 'অবসিডিয়ান অ্যাম্বার', swatch: '#141416', accent: '#E5A94C' },
];

export const ANNIVERSARY_POSTER_THEMES: PosterThemeOption[] = [
  { id: 'botanical-ivory', label: 'বোটানিক্যাল আইভরি', swatch: '#0E3B31', accent: '#C8A15A' },
  { id: 'royal-maroon', label: 'রয়্যাল মেরুন', swatch: '#4B1224', accent: '#E9C682' },
  { id: 'pearl-linen', label: 'পার্ল লিনেন', swatch: '#FAF7F2', accent: '#8E735B' },
  { id: 'midnight-starlight', label: 'মিডনাইট স্টারলাইট', swatch: '#0C1A36', accent: '#F0D395' },
  { id: 'garden-sage', label: 'গার্ডেন সেজ', swatch: '#3B5647', accent: '#D8A2A8' },
];

export const POSTER_WIDTH = 400;
export const POSTER_HEIGHT = 520;

const FONT_BN = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
const FONT_BN_SERIF = "'Noto Serif Bengali', 'Playfair Display', Georgia, serif";
const FONT_EN_SERIF = "'Playfair Display', Georgia, serif";

export interface BirthdayPosterProps {
  themeId: string;
  member: Member;
  photoSrc?: string;
  dateBadge: string;
  isPassed?: boolean;
  senderName: string;
}

export interface AnniversaryPosterProps {
  themeId: string;
  primaryMember: Member;
  spouseMember?: Member;
  customPhoto?: string | null;
  milestoneText: string;
  marriageDateStr: string;
  senderName: string;
}

function AvatarImage({
  src,
  alt,
  initial,
  bg,
  color,
  fontSize = 36,
}: {
  src?: string | null;
  alt: string;
  initial: string;
  bg: string;
  color: string;
  fontSize?: number;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    );
  }
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_BN_SERIF,
        fontSize,
        fontWeight: 700,
      }}
    >
      {initial}
    </div>
  );
}

function QrBadge({ fgColor, borderColor }: { fgColor: string; borderColor: string }) {
  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        padding: 4,
        borderRadius: 10,
        border: `1px solid ${borderColor}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <QRCodeSVG value="https://familyroom1.vercel.app/" size={30} level="M" fgColor={fgColor} bgColor="#FFFFFF" />
    </div>
  );
}

/**
 * Exact 400x520 portrait Birthday Poster — 5 unique designs.
 * Pure flex flow layout ensures zero overlapping text on screen and PNG export.
 */
export const BirthdayPosterCanvas: React.FC<BirthdayPosterProps> = ({
  themeId,
  member,
  photoSrc,
  dateBadge,
  isPassed,
  senderName,
}) => {
  const displaySender = senderName.trim() || 'শুভাকাঙ্ক্ষী • পরিবারের সকলে';
  const wishQuote = isPassed
    ? '“দেরিতে হলেও পরিবারের পক্ষ থেকে জন্মদিনের প্রাণঢালা শুভেচ্ছা, সুস্বাস্থ্য ও দীর্ঘায়ু কামনা করছি।”'
    : '“আপনার প্রতিটি দিন আনন্দ, সুস্বাস্থ্য, শান্তি ও অফুরন্ত বরকতে ভরে উঠুক — এই কামনাই করি।”';

  // Theme 2: Editorial Cream Magazine
  if (themeId === 'editorial-cream') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background: 'linear-gradient(180deg, #FBF7F0 0%, #F4EBDD 100%)',
          padding: 16,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#2B211A',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            border: '1.5px solid #B85D3B',
            borderRadius: 16,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
            backgroundColor: 'rgba(255,252,247,0.72)',
          }}
        >
          {/* Masthead */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #DCCAB5', paddingBottom: 10 }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 9, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#B85D3B', fontWeight: 700 }}>
                Special Edition
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 16, fontWeight: 700, color: '#2B211A', lineHeight: 1.2 }}>
                Birthday Journal
              </div>
            </div>
            <QrBadge fgColor="#2B211A" borderColor="#DCCAB5" />
          </div>

          {/* Arched Portrait + Name */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '8px 0' }}>
            <div
              style={{
                width: 142,
                height: 168,
                borderRadius: '80px 80px 14px 14px',
                padding: 4,
                border: '1.5px solid #B85D3B',
                backgroundColor: '#FFFFFF',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ width: '100%', height: '100%', borderRadius: '74px 74px 10px 10px', overflow: 'hidden' }}>
                <AvatarImage
                  src={photoSrc}
                  alt={member.name}
                  initial={member.name.slice(0, 1)}
                  bg="linear-gradient(160deg, #E8D5C1 0%, #D4B497 100%)"
                  color="#3E2A1E"
                  fontSize={44}
                />
              </div>
            </div>

            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: '#FFFFFF',
                backgroundColor: '#B85D3B',
                padding: '3px 12px',
                borderRadius: 999,
              }}
            >
              {dateBadge}
            </div>

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 28, fontWeight: 700, color: '#B85D3B', lineHeight: 1.15 }}>
                {isPassed ? 'Belated Wishes' : 'Happy Birthday'}
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 21, fontWeight: 700, color: '#2B211A', lineHeight: 1.35, marginTop: 4, wordBreak: 'break-word' }}>
                {member.name}
              </div>
              {member.nameEn && (
                <div style={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#7D6351', marginTop: 2 }}>
                  {member.nameEn}
                </div>
              )}
            </div>

            <p style={{ fontSize: 11.5, lineHeight: 1.55, color: '#534134', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {wishQuote}
            </p>
          </div>

          {/* Footer */}
          <div style={{ borderTop: '1px solid #DCCAB5', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#9C7B63', fontWeight: 700 }}>
              Warmest Regards
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13.5, fontWeight: 700, color: '#2B211A', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#8A7361', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 3: Royal Emerald Crest
  if (themeId === 'royal-emerald') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background: 'radial-gradient(circle at 50% 30%, #155B4D 0%, #0B3A31 58%, #06211B 100%)',
          padding: 14,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#FDF7EA',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            border: '2px solid #DFBE7E',
            borderRadius: 18,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 2 }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#DFBE7E', fontWeight: 700 }}>
                Royal Celebration
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 16, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3 }}>
                শুভ জন্মদিন
              </div>
            </div>
            <QrBadge fgColor="#0B3A31" borderColor="#DFBE7E" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative', zIndex: 2 }}>
            {/* Laurel Circle */}
            <div
              style={{
                width: 142,
                height: 142,
                borderRadius: '50%',
                padding: 4,
                background: 'linear-gradient(135deg, #F5DFA9 0%, #B88B44 50%, #F5DFA9 100%)',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ width: '100%', height: '100%', borderRadius: '50%', border: '3px solid #0B3A31', overflow: 'hidden', boxSizing: 'border-box' }}>
                <AvatarImage
                  src={photoSrc}
                  alt={member.name}
                  initial={member.name.slice(0, 1)}
                  bg="linear-gradient(160deg, #175447 0%, #092B24 100%)"
                  color="#F5DFA9"
                  fontSize={44}
                />
              </div>
            </div>

            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: '#08241E',
                background: 'linear-gradient(90deg, #E8CA8C 0%, #F8E8C2 50%, #E8CA8C 100%)',
                padding: '3px 14px',
                borderRadius: 999,
              }}
            >
              ✦ {dateBadge} ✦
            </div>

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 27, fontWeight: 700, color: '#F3D99B', lineHeight: 1.15 }}>
                Happy Birthday
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, margin: '6px 0' }}>
                <span style={{ width: 42, height: 1, backgroundColor: 'rgba(223,190,126,0.55)' }} />
                <span style={{ color: '#DFBE7E', fontSize: 11 }}>❖</span>
                <span style={{ width: 42, height: 1, backgroundColor: 'rgba(223,190,126,0.55)' }} />
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 21, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {member.name}
              </div>
              {member.nameEn && (
                <div style={{ fontSize: 9.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#B4DFD5', marginTop: 2 }}>
                  {member.nameEn}
                </div>
              )}
            </div>

            <p style={{ fontSize: 11.5, lineHeight: 1.55, color: '#E3F0EC', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {wishQuote}
            </p>
          </div>

          <div style={{ borderTop: '1px solid rgba(223,190,126,0.35)', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#DFBE7E', fontWeight: 700 }}>
              With Prayers &amp; Blessings
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13.5, fontWeight: 700, color: '#FFF6E0', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#9FC4BA', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 4: Rose Quartz Soirée
  if (themeId === 'rose-quartz') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background:
            'radial-gradient(circle at 18% 15%, rgba(235, 169, 188, 0.45) 0%, transparent 48%), radial-gradient(circle at 86% 85%, rgba(226, 190, 152, 0.38) 0%, transparent 48%), linear-gradient(160deg, #FFF7F8 0%, #FCECEF 55%, #F7E1E6 100%)',
          padding: 16,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#4F1F30',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            border: '1.5px solid #C97D92',
            borderRadius: 22,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
            backgroundColor: 'rgba(255,255,255,0.62)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 9, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#A6425E', fontWeight: 700 }}>
                With Love &amp; Grace
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 16, fontStyle: 'italic', fontWeight: 700, color: '#4F1F30' }}>
                Birthday Wish
              </div>
            </div>
            <QrBadge fgColor="#4F1F30" borderColor="#E0B1BE" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 140,
                height: 140,
                borderRadius: '50%',
                padding: 4,
                background: 'linear-gradient(145deg, #E8B4C2 0%, #A6425E 55%, #E7C39D 100%)',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ width: '100%', height: '100%', borderRadius: '50%', border: '3px solid #FFF7F8', overflow: 'hidden', boxSizing: 'border-box' }}>
                <AvatarImage
                  src={photoSrc}
                  alt={member.name}
                  initial={member.name.slice(0, 1)}
                  bg="linear-gradient(160deg, #F0C4D1 0%, #C76E89 100%)"
                  color="#FFFFFF"
                  fontSize={44}
                />
              </div>
            </div>

            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: '#A6425E',
                backgroundColor: '#FFFFFF',
                border: '1px solid #DFB0BE',
                padding: '3px 14px',
                borderRadius: 999,
              }}
            >
              ♥ {dateBadge} ♥
            </div>

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 29, fontWeight: 700, color: '#9E3755', lineHeight: 1.15 }}>
                {isPassed ? 'শুভ জন্মদিন' : 'Happy Birthday'}
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 21, fontWeight: 700, color: '#4F1F30', lineHeight: 1.35, marginTop: 4, wordBreak: 'break-word' }}>
                {member.name}
              </div>
              {member.nameEn && (
                <div style={{ fontSize: 9.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8A5266', marginTop: 2 }}>
                  {member.nameEn}
                </div>
              )}
            </div>

            <p style={{ fontSize: 11.5, lineHeight: 1.55, color: '#693245', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {wishQuote}
            </p>
          </div>

          <div style={{ borderTop: '1px solid #E3BAC6', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#A6425E', fontWeight: 700 }}>
              Sent With Love
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13.5, fontWeight: 700, color: '#4F1F30', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#916072', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 5: Obsidian Amber Noir
  if (themeId === 'obsidian-amber') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background: 'linear-gradient(155deg, #101012 0%, #1C1917 60%, #12100E 100%)',
          padding: 18,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#F5F2EB',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            borderLeft: '4px solid #E5A94C',
            borderTop: '1px solid rgba(229,169,76,0.35)',
            borderRight: '1px solid rgba(229,169,76,0.35)',
            borderBottom: '1px solid rgba(229,169,76,0.35)',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: '#E5A94C', fontWeight: 700 }}>
                Noir Edition
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 16, fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.06em' }}>
                CELEBRATION
              </div>
            </div>
            <QrBadge fgColor="#141416" borderColor="#E5A94C" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 11 }}>
            <div
              style={{
                width: 142,
                height: 142,
                borderRadius: 18,
                padding: 3,
                background: 'linear-gradient(135deg, #F5CE82 0%, #D98F2B 100%)',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ width: '100%', height: '100%', borderRadius: 15, overflow: 'hidden', border: '2px solid #141416', boxSizing: 'border-box' }}>
                <AvatarImage
                  src={photoSrc}
                  alt={member.name}
                  initial={member.name.slice(0, 1)}
                  bg="linear-gradient(145deg, #2D261F 0%, #171412 100%)"
                  color="#E5A94C"
                  fontSize={44}
                />
              </div>
            </div>

            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#141416', backgroundColor: '#E5A94C', padding: '3px 12px', borderRadius: 4 }}>
              {dateBadge}
            </div>

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 28, fontWeight: 700, color: '#F3D08D', lineHeight: 1.15 }}>
                Happy Birthday
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 21, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, marginTop: 4, wordBreak: 'break-word' }}>
                {member.name}
              </div>
              {member.nameEn && (
                <div style={{ fontSize: 9.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#B7AA98', marginTop: 2 }}>
                  {member.nameEn}
                </div>
              )}
            </div>

            <p style={{ fontSize: 11.5, lineHeight: 1.55, color: '#D6CFC4', textAlign: 'center', margin: 0, maxWidth: 295 }}>
              {wishQuote}
            </p>
          </div>

          <div style={{ borderTop: '1px solid rgba(229,169,76,0.28)', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#E5A94C', fontWeight: 700 }}>
              Warm Wishes From
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13.5, fontWeight: 700, color: '#FFFFFF', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#9E9384', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 1 (Default): Midnight Gold Halo — 400x520 portrait
  return (
    <div
      style={{
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        boxSizing: 'border-box',
        background:
          'radial-gradient(circle at 50% 34%, rgba(232, 201, 155, 0.24) 0%, rgba(200, 138, 91, 0.08) 30%, transparent 60%), radial-gradient(circle at 12% 88%, rgba(14, 124, 134, 0.36) 0%, transparent 50%), linear-gradient(155deg, #061224 0%, #0C2544 45%, #0D394A 78%, #07192B 100%)',
        padding: 14,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONT_BN,
        color: '#FFFFFF',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: 1,
          border: '1.5px solid rgba(232, 201, 155, 0.52)',
          borderRadius: 20,
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Subtle decorative corner ticks */}
        <svg
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.2 }}
          viewBox="0 0 372 492"
          preserveAspectRatio="xMidYMid slice"
        >
          <g stroke="#E8C99B" strokeWidth="0.7" fill="none">
            <circle cx="186" cy="182" r="88" strokeDasharray="3 5" />
            <circle cx="186" cy="182" r="118" strokeOpacity="0.45" />
          </g>
        </svg>

        {/* Masthead */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 2 }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 9, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#9ADCE3', fontWeight: 700 }}>
              Celebrating Life
            </div>
            <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 15, fontWeight: 700, color: '#F5E0BE', letterSpacing: '0.1em' }}>
              BIRTHDAY EDITION
            </div>
          </div>
          <QrBadge fgColor="#0C2544" borderColor="rgba(232,201,155,0.8)" />
        </div>

        {/* Centerpiece */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative', zIndex: 2 }}>
          <div
            style={{
              width: 142,
              height: 142,
              borderRadius: '50%',
              padding: 4,
              background: 'linear-gradient(135deg, #F8E8C8 0%, #C88A5B 38%, #63CED8 72%, #F3DEC0 100%)',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ width: '100%', height: '100%', borderRadius: '50%', border: '3px solid #0A203A', overflow: 'hidden', boxSizing: 'border-box' }}>
              <AvatarImage
                src={photoSrc}
                alt={member.name}
                initial={member.name.slice(0, 1)}
                bg="linear-gradient(160deg, #123859 0%, #0B4A54 100%)"
                color="#F5E0BE"
                fontSize={44}
              />
            </div>
          </div>

          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: '#091A30',
              background: 'linear-gradient(90deg, #F3DEC0 0%, #D9A66E 50%, #F3DEC0 100%)',
              padding: '3px 14px',
              borderRadius: 999,
            }}
          >
            {dateBadge}
          </div>

          <div style={{ textAlign: 'center', width: '100%' }}>
            <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 30, fontWeight: 700, color: '#F6E1BF', lineHeight: 1.12 }}>
              {isPassed ? 'শুভ জন্মদিন' : 'Happy Birthday'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, margin: '6px 0' }}>
              <span style={{ width: 42, height: 1, backgroundColor: '#E8C99B' }} />
              <span style={{ color: '#78D4DE', fontSize: 10 }}>◆</span>
              <span style={{ width: 42, height: 1, backgroundColor: '#E8C99B' }} />
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 21, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, wordBreak: 'break-word' }}>
              {member.name}
            </div>
            {member.nameEn && (
              <div style={{ fontSize: 9.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#9ADCE3', marginTop: 2 }}>
                {member.nameEn}
              </div>
            )}
          </div>

          <p style={{ fontSize: 11.5, lineHeight: 1.55, color: '#DCEBF2', textAlign: 'center', margin: 0, maxWidth: 300 }}>
            {wishQuote}
          </p>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid rgba(232,201,155,0.35)', paddingTop: 10, textAlign: 'center', position: 'relative', zIndex: 2 }}>
          <div style={{ fontSize: 8.5, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#9ADCE3', fontWeight: 700 }}>
            With Warm Wishes
          </div>
          <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13.5, fontWeight: 700, color: '#F5E0BE', marginTop: 2, wordBreak: 'break-word' }}>
            {displaySender}
          </div>
          <div style={{ fontSize: 8.5, color: '#B8D7E4', marginTop: 2 }}>
            Designed by Md. Omar Faruk • Family Room Archive
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Exact 400x520 portrait Wedding Anniversary Poster — 5 unique designs.
 * Strictly zero negative-margin overlapping elements so preview and PNG download are pixel-identical.
 */
export const AnniversaryPosterCanvas: React.FC<AnniversaryPosterProps> = ({
  themeId,
  primaryMember,
  spouseMember,
  customPhoto,
  milestoneText,
  marriageDateStr,
  senderName,
}) => {
  const displaySender = senderName.trim() || 'শুভকামনায়: পরিবারের সকলে';
  const spouseName = spouseMember?.name || 'স্ত্রী/স্বামী';
  const spousePhoto = customPhoto || spouseMember?.photoUrl;
  const blessing = '“আল্লাহ তায়ালা আপনাদের দাম্পত্য জীবনকে আজীবন ভালোবাসা, শান্তি ও অফুরন্ত বরকতে ভরিয়ে রাখুন।”';

  const DualPortraits = ({
    borderGrad,
    innerBg,
    innerBorder,
    shape,
    sealBg,
    sealBorder,
    sealColor,
  }: {
    borderGrad: string;
    innerBg: string;
    innerBorder: string;
    shape: 'arch' | 'circle' | 'rounded';
    sealBg: string;
    sealBorder: string;
    sealColor: string;
  }) => {
    const radius = shape === 'arch' ? '60px 60px 12px 12px' : shape === 'circle' ? '999px' : '18px';
    const innerRadius = shape === 'arch' ? '56px 56px 9px 9px' : shape === 'circle' ? '999px' : '15px';
    const h = shape === 'circle' ? 112 : 128;
    const w = shape === 'circle' ? 112 : 106;

    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <div style={{ width: w, height: h, borderRadius: radius, padding: 3, background: borderGrad, boxSizing: 'border-box', flexShrink: 0 }}>
          <div style={{ width: '100%', height: '100%', borderRadius: innerRadius, overflow: 'hidden', border: `2px solid ${innerBorder}`, boxSizing: 'border-box' }}>
            <AvatarImage
              src={primaryMember.photoUrl}
              alt={primaryMember.name}
              initial={primaryMember.name.slice(0, 1)}
              bg={innerBg}
              color="#F3DFB8"
              fontSize={34}
            />
          </div>
        </div>

        {/* Pure-flow heart seal between portraits (never overlaps names) */}
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: sealBg,
            border: `2px solid ${sealBorder}`,
            color: sealColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            flexShrink: 0,
          }}
        >
          ♥
        </div>

        <div style={{ width: w, height: h, borderRadius: radius, padding: 3, background: borderGrad, boxSizing: 'border-box', flexShrink: 0 }}>
          <div style={{ width: '100%', height: '100%', borderRadius: innerRadius, overflow: 'hidden', border: `2px solid ${innerBorder}`, boxSizing: 'border-box' }}>
            <AvatarImage
              src={spousePhoto}
              alt={spouseName}
              initial={spouseName.slice(0, 1)}
              bg={innerBg}
              color="#F3DFB8"
              fontSize={34}
            />
          </div>
        </div>
      </div>
    );
  };

  // Theme 2: Royal Maroon & Gold
  if (themeId === 'royal-maroon') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background: 'radial-gradient(circle at 50% 28%, #6D1D36 0%, #441022 58%, #280813 100%)',
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#FFF6E8',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            border: '2px solid #E9C682',
            borderRadius: 20,
            padding: '18px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 8.5, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#E9C682', fontWeight: 700 }}>
                Royal Union
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 15, fontWeight: 700, color: '#FFF6E8' }}>
                Wedding Anniversary
              </div>
            </div>
            <QrBadge fgColor="#441022" borderColor="#E9C682" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#F5DBA3' }}>
              ✦ {milestoneText} ✦
            </div>

            <DualPortraits
              borderGrad="linear-gradient(150deg, #F6E2B3 0%, #C59546 55%, #F6E2B3 100%)"
              innerBg="linear-gradient(160deg, #6A1B34 0%, #370C1B 100%)"
              innerBorder="#3D0F1E"
              shape="arch"
              sealBg="#E9C682"
              sealBorder="#FFF6E8"
              sealColor="#441022"
            />

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {primaryMember.name}
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontStyle: 'italic', fontSize: 15, color: '#E9C682', lineHeight: 1.1, margin: '2px 0' }}>
                &amp;
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {spouseName}
              </div>
            </div>

            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#2B0A15', backgroundColor: '#E9C682', padding: '3px 14px', borderRadius: 999 }}>
              {marriageDateStr}
            </div>

            <p style={{ fontSize: 11, lineHeight: 1.55, color: '#F5E4E8', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {blessing}
            </p>
          </div>

          <div style={{ borderTop: '1px solid rgba(233,198,130,0.38)', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#E9C682', fontWeight: 700 }}>
              With Prayers &amp; Blessings
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#FFF6E8', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#D3B0BA', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 3: Minimalist Pearl Linen
  if (themeId === 'pearl-linen') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background: 'linear-gradient(180deg, #FDFBF8 0%, #F4EFE8 100%)',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#342B24',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            border: '1px solid #C2B09C',
            borderRadius: 12,
            padding: '20px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E5DCD0', paddingBottom: 10 }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 8.5, letterSpacing: '0.26em', textTransform: 'uppercase', color: '#8E735B', fontWeight: 700 }}>
                Timeless Love
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 16, fontWeight: 700, color: '#342B24' }}>
                Anniversary
              </div>
            </div>
            <QrBadge fgColor="#342B24" borderColor="#E5DCD0" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 11 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#8E735B', letterSpacing: '0.08em' }}>
              {milestoneText}
            </div>

            <DualPortraits
              borderGrad="linear-gradient(150deg, #C7B29B 0%, #8E735B 100%)"
              innerBg="linear-gradient(150deg, #E9DFD3 0%, #D4C5B4 100%)"
              innerBorder="#FFFFFF"
              shape="circle"
              sealBg="#F4EFE8"
              sealBorder="#BFA992"
              sealColor="#8E735B"
            />

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#2B231D', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {primaryMember.name}
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontStyle: 'italic', fontSize: 15, color: '#8E735B', lineHeight: 1.1, margin: '2px 0' }}>
                &amp;
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#2B231D', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {spouseName}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 220 }}>
              <span style={{ flex: 1, height: 1, backgroundColor: '#D6C8B8' }} />
              <span style={{ fontSize: 10.5, fontWeight: 600, color: '#6E5641', whiteSpace: 'nowrap' }}>{marriageDateStr}</span>
              <span style={{ flex: 1, height: 1, backgroundColor: '#D6C8B8' }} />
            </div>

            <p style={{ fontSize: 11, lineHeight: 1.55, color: '#54473D', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {blessing}
            </p>
          </div>

          <div style={{ borderTop: '1px solid #E5DCD0', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#8E735B', fontWeight: 700 }}>
              With Gratitude &amp; Love
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#342B24', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#8F8073', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 4: Midnight Starlight
  if (themeId === 'midnight-starlight') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background:
            'radial-gradient(circle at 50% 25%, rgba(240, 211, 149, 0.16) 0%, transparent 50%), linear-gradient(160deg, #071226 0%, #0E2044 55%, #071329 100%)',
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#FFFFFF',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            border: '1.5px solid rgba(240, 211, 149, 0.55)',
            borderRadius: 20,
            padding: '18px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 8.5, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#B7D0F5', fontWeight: 700 }}>
                Written In The Stars
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 15, fontWeight: 700, color: '#F0D395' }}>
                Wedding Anniversary
              </div>
            </div>
            <QrBadge fgColor="#0C1A36" borderColor="#F0D395" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#F0D395' }}>
              ✦ {milestoneText} ✦
            </div>

            <DualPortraits
              borderGrad="linear-gradient(145deg, #F8E5B8 0%, #D2A354 50%, #98BEEB 100%)"
              innerBg="linear-gradient(160deg, #163061 0%, #0A1836 100%)"
              innerBorder="#0C1A36"
              shape="rounded"
              sealBg="#152B56"
              sealBorder="#F0D395"
              sealColor="#F0D395"
            />

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {primaryMember.name}
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontStyle: 'italic', fontSize: 15, color: '#F0D395', lineHeight: 1.1, margin: '2px 0' }}>
                &amp;
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {spouseName}
              </div>
            </div>

            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#0C1A36', backgroundColor: '#F0D395', padding: '3px 14px', borderRadius: 999 }}>
              {marriageDateStr}
            </div>

            <p style={{ fontSize: 11, lineHeight: 1.55, color: '#DCE7F8', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {blessing}
            </p>
          </div>

          <div style={{ borderTop: '1px solid rgba(240,211,149,0.3)', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#B7D0F5', fontWeight: 700 }}>
              With Prayers &amp; Blessings
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#F0D395', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#9EB3D4', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 5: Garden Blush & Sage
  if (themeId === 'garden-sage') {
    return (
      <div
        style={{
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          boxSizing: 'border-box',
          background: 'linear-gradient(155deg, #2E4538 0%, #3E5C4B 55%, #283D31 100%)',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: FONT_BN,
          color: '#2A3B31',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            background: 'linear-gradient(180deg, #FFF9F8 0%, #F9EFEF 100%)',
            borderRadius: 18,
            border: '1.5px solid #D8A2A8',
            padding: '18px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 8.5, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#8F5961', fontWeight: 700 }}>
                Forever Together
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 15, fontWeight: 700, color: '#2A3B31' }}>
                Anniversary Blessings
              </div>
            </div>
            <QrBadge fgColor="#2A3B31" borderColor="#D8A2A8" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#8F5961' }}>
              ✿ {milestoneText} ✿
            </div>

            <DualPortraits
              borderGrad="linear-gradient(150deg, #E2B3B9 0%, #4E725E 100%)"
              innerBg="linear-gradient(160deg, #4E725E 0%, #2D4437 100%)"
              innerBorder="#FFF9F8"
              shape="arch"
              sealBg="#C97F8A"
              sealBorder="#FFF9F8"
              sealColor="#FFFFFF"
            />

            <div style={{ textAlign: 'center', width: '100%' }}>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#2A3B31', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {primaryMember.name}
              </div>
              <div style={{ fontFamily: FONT_EN_SERIF, fontStyle: 'italic', fontSize: 15, color: '#A5636D', lineHeight: 1.1, margin: '2px 0' }}>
                &amp;
              </div>
              <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#2A3B31', lineHeight: 1.35, wordBreak: 'break-word' }}>
                {spouseName}
              </div>
            </div>

            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#FFFFFF', backgroundColor: '#3E5C4B', padding: '3px 14px', borderRadius: 999 }}>
              {marriageDateStr}
            </div>

            <p style={{ fontSize: 11, lineHeight: 1.55, color: '#45544B', textAlign: 'center', margin: 0, maxWidth: 300 }}>
              {blessing}
            </p>
          </div>

          <div style={{ borderTop: '1px solid #DFB9BE', paddingTop: 10, textAlign: 'center' }}>
            <div style={{ fontSize: 8.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#8F5961', fontWeight: 700 }}>
              With Love &amp; Prayers
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#2A3B31', marginTop: 2, wordBreak: 'break-word' }}>
              {displaySender}
            </div>
            <div style={{ fontSize: 8.5, color: '#6E7A72', marginTop: 2 }}>
              Family Room Archive • familyroom1.vercel.app
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Theme 1 (Default): Botanical Ivory & Emerald — Zero overlap guaranteed
  return (
    <div
      style={{
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        boxSizing: 'border-box',
        background: 'linear-gradient(150deg, #0B2D26 0%, #114036 52%, #08231D 100%)',
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONT_BN,
        color: '#0D332B',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: 1,
          borderRadius: 18,
          border: '1.5px solid #C8A15A',
          background:
            'radial-gradient(circle at 50% 34%, rgba(255,255,255,0.96) 0%, rgba(252,245,232,0.94) 55%, rgba(242,229,206,0.98) 100%)',
          padding: '18px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Inner hairline frame */}
        <div
          style={{
            position: 'absolute',
            inset: 7,
            borderRadius: 12,
            border: '1px solid rgba(197, 155, 67, 0.42)',
            pointerEvents: 'none',
          }}
        />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 2, padding: '0 2px' }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid #C59B43',
              backgroundColor: 'rgba(13,51,43,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="14" viewBox="0 0 28 20" fill="none">
              <circle cx="10.5" cy="10" r="5.5" stroke="#0D332B" strokeWidth="1.4" />
              <circle cx="17.5" cy="10" r="5.5" stroke="#B68934" strokeWidth="1.4" />
            </svg>
          </div>
          <div style={{ textAlign: 'center', flex: 1, padding: '0 6px' }}>
            <div style={{ fontSize: 8, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#8A6A2C', fontWeight: 700 }}>
              With Gratitude &amp; Love
            </div>
            <div style={{ fontFamily: FONT_EN_SERIF, fontSize: 14, fontWeight: 700, color: '#0D332B', letterSpacing: '0.06em' }}>
              Wedding Anniversary
            </div>
          </div>
          <QrBadge fgColor="#0D332B" borderColor="rgba(197,155,67,0.65)" />
        </div>

        {/* Center Pavilion */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative', zIndex: 2 }}>
          <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#9E2A47' }}>
            {milestoneText}
          </div>

          <div
            style={{
              padding: '12px 12px',
              borderRadius: '72px 72px 18px 18px',
              background: 'linear-gradient(165deg, #0E3B31 0%, #165144 60%, #0C2F27 100%)',
              border: '1.5px solid #D4B06A',
              boxSizing: 'border-box',
            }}
          >
            <DualPortraits
              borderGrad="linear-gradient(160deg, #F6E4BE 0%, #C59B43 60%, #E7CE99 100%)"
              innerBg="linear-gradient(180deg, #174A3E 0%, #0B2A23 100%)"
              innerBorder="#0A2620"
              shape="arch"
              sealBg="radial-gradient(circle at 35% 30%, #C23C5E 0%, #9E2A47 62%, #6B172C 100%)"
              sealBorder="#F6E4BE"
              sealColor="#FFF5E6"
            />
          </div>

          <div style={{ textAlign: 'center', width: '100%' }}>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#0D332B', lineHeight: 1.35, wordBreak: 'break-word' }}>
              {primaryMember.name}
            </div>
            <div style={{ fontFamily: FONT_EN_SERIF, fontStyle: 'italic', fontSize: 15, color: '#B68934', lineHeight: 1.1, margin: '2px 0' }}>
              &amp;
            </div>
            <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 17.5, fontWeight: 700, color: '#0D332B', lineHeight: 1.35, wordBreak: 'break-word' }}>
              {spouseName}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 220 }}>
            <span style={{ flex: 1, height: 1, backgroundColor: 'rgba(197,155,67,0.55)' }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: '#7D5B22', whiteSpace: 'nowrap' }}>{marriageDateStr}</span>
            <span style={{ flex: 1, height: 1, backgroundColor: 'rgba(197,155,67,0.55)' }} />
          </div>

          <p style={{ fontSize: 11, lineHeight: 1.55, color: '#2F463F', textAlign: 'center', margin: 0, maxWidth: 300 }}>
            {blessing}
          </p>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid rgba(197,155,67,0.45)', paddingTop: 10, textAlign: 'center', position: 'relative', zIndex: 2 }}>
          <div style={{ fontSize: 8, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#8A6A2C', fontWeight: 700 }}>
            With Prayers &amp; Blessings
          </div>
          <div style={{ fontFamily: FONT_BN_SERIF, fontSize: 13, fontWeight: 700, color: '#0D332B', marginTop: 2, wordBreak: 'break-word' }}>
            {displaySender}
          </div>
          <div style={{ fontSize: 8, color: '#5C6F69', marginTop: 2 }}>
            Md. Omar Faruk • Family Room Archive
          </div>
        </div>
      </div>
    </div>
  );
};
