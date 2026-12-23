import React from 'react';
import { PREMIUM_FONT_PAIRINGS } from '../constants/categories';
import { RichInvitationTemplate } from '../constants/templates';
import { StudioLanguage } from '../types';
import { getContrastTextColor, isDarkHex } from '../utils/colorContrast';

interface TemplatePreviewArtProps {
  template: RichInvitationTemplate;
  lang: StudioLanguage;
  compact?: boolean;
}

function getMonogram(headline: string): string {
  const parts = headline
    .replace(/&|ও|'s/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${Array.from(parts[0])[0] || ''}${Array.from(parts[1])[0] || ''}`;
  }
  return Array.from(parts[0] || 'F')[0] || 'F';
}

/**
 * Artisan layered SVG + CSS editorial invitation renderer.
 * Zero external image dependencies, razor-sharp at any DPI, and 12 genuinely
 * distinct structural compositions (Mughal arch, Jamdani alpona, lantern dome,
 * marigold holud, botanical olive wreath, Art Deco sunburst, Swiss editorial,
 * vintage airmail stamp, classic wax-seal frame, festive bunting, split spine, bold poster).
 */
export const TemplatePreviewArt: React.FC<TemplatePreviewArtProps> = React.memo(({
  template,
  lang,
  compact = false,
}) => {
  const isBn = lang === 'bn';
  const font = PREMIUM_FONT_PAIRINGS.find((f) => f.id === template.fontPairingId) || PREMIUM_FONT_PAIRINGS[0];
  const dark = isDarkHex(template.previewBg);
  const accentFg = getContrastTextColor(template.accentColor, '#FFFFFF', '#0F172A');

  const eyebrow = isBn ? template.sampleEyebrowBn : template.sampleEyebrowEn;
  const headline = isBn ? template.sampleHeadlineBn : template.sampleHeadlineEn;
  const dateText = isBn ? template.sampleDateBn : template.sampleDateEn;
  const venue = isBn ? template.sampleVenueBn : template.sampleVenueEn;
  const monogram = getMonogram(headline);
  const rsvpLabel = isBn ? 'সাদর আমন্ত্রণ' : 'Save the Date';

  const padClass = compact ? 'p-3.5' : 'p-6 sm:p-8';

  // Pure-CSS subtle tactile paper sheen (zero GPU blur cost)
  const paperBackground = dark
    ? `radial-gradient(ellipse at 50% 0%, ${template.accentColor}26 0%, transparent 58%), radial-gradient(ellipse at 50% 100%, rgba(0,0,0,0.34) 0%, transparent 60%), ${template.previewBg}`
    : `radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.72) 0%, transparent 55%), radial-gradient(ellipse at 100% 100%, ${template.accentColor}16 0%, transparent 55%), ${template.previewBg}`;

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between select-none ${padClass}`}
      style={{
        background: paperBackground,
        color: template.textColor,
        fontFamily: font.bodyFont,
      }}
    >
      {/* Delicate micro paper grain lines (ultra-lightweight CSS) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: dark ? 0.045 : 0.032,
          backgroundImage: `repeating-linear-gradient(0deg, ${template.accentColor} 0px, ${template.accentColor} 1px, transparent 1px, transparent 6px)`,
        }}
      />

      {/* 1. ROYAL MUGHAL / FLORAL ARCH */}
      {template.layout === 'arch-floral' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          {/* Outer frame */}
          <rect x="8" y="8" width="224" height="304" fill="none" stroke={template.accentColor} strokeWidth="0.7" opacity="0.35" />
          {/* Double Mughal arch */}
          <path d="M22 300 L22 114 Q22 52 120 26 Q218 52 218 114 L218 300 Z" fill="none" stroke={template.accentColor} strokeWidth="1.6" opacity="0.78" />
          <path d="M30 293 L30 118 Q30 62 120 36 Q210 62 210 118 L210 293 Z" fill="none" stroke={template.accentColor} strokeWidth="0.7" strokeDasharray="3 3" opacity="0.55" />
          {/* Apex floral crown */}
          <g transform="translate(120, 26)" fill={template.accentColor}>
            <circle cx="0" cy="0" r="4.5" opacity="0.9" />
            <ellipse cx="-11" cy="2" rx="7" ry="3.2" transform="rotate(-18 -11 2)" opacity="0.55" />
            <ellipse cx="11" cy="2" rx="7" ry="3.2" transform="rotate(18 11 2)" opacity="0.55" />
            <ellipse cx="-21" cy="7" rx="5.5" ry="2.5" transform="rotate(-32 -21 7)" opacity="0.38" />
            <ellipse cx="21" cy="7" rx="5.5" ry="2.5" transform="rotate(32 21 7)" opacity="0.38" />
          </g>
          {/* Side floral sprigs */}
          <g stroke={template.accentColor} fill="none" opacity="0.55" strokeWidth="1.1">
            <path d="M18 168 Q28 148 22 126" />
            <path d="M222 168 Q212 148 218 126" />
          </g>
          <circle cx="26" cy="148" r="2.6" fill={template.accentColor} opacity="0.55" />
          <circle cx="214" cy="148" r="2.6" fill={template.accentColor} opacity="0.55" />
          {/* Bottom corner flourishes */}
          <path d="M28 292 Q50 288 54 268" fill="none" stroke={template.accentColor} strokeWidth="0.9" opacity="0.45" />
          <path d="M212 292 Q190 288 186 268" fill="none" stroke={template.accentColor} strokeWidth="0.9" opacity="0.45" />
          {/* Subtle inner crest tint */}
          <path d="M36 286 L36 122 Q36 72 120 46 Q204 72 204 122 L204 286 Z" fill={template.accentColor} opacity="0.04" />
        </svg>
      )}

      {/* 2. BENGALI JAMDANI ALPONA */}
      {template.layout === 'alpona-bengali' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
          {/* Jamdani woven double border */}
          <rect x="8" y="8" width="224" height="304" fill="none" stroke={template.accentColor} strokeWidth="2.4" opacity="0.72" />
          <rect x="14" y="14" width="212" height="292" fill="none" stroke={template.accentColor} strokeWidth="0.7" strokeDasharray="4 3" opacity="0.65" />
          <rect x="20" y="20" width="200" height="280" fill="none" stroke={template.accentColor} strokeWidth="1" opacity="0.48" />
          {/* Four corner kalka/lotus motifs */}
          {[[20, 20, 0], [220, 20, 90], [220, 300, 180], [20, 300, 270]].map(([cx, cy, rot], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy}) rotate(${rot})`} opacity="0.75">
              <path d="M0 0 Q20 2 24 22 Q10 18 0 0 Z" fill={template.accentColor} />
              <circle cx="8" cy="8" r="2.2" fill={template.previewBg} />
              <path d="M28 0 Q34 8 28 16" fill="none" stroke={template.accentColor} strokeWidth="1" />
              <path d="M0 28 Q8 34 16 28" fill="none" stroke={template.accentColor} strokeWidth="1" />
            </g>
          ))}
          {/* Top intricate Alpona Lotus Mandala */}
          <g transform="translate(120, 56)" opacity="0.82" stroke={template.accentColor} fill="none">
            <circle r="24" strokeWidth="1" opacity="0.65" />
            <circle r="17" strokeWidth="0.8" strokeDasharray="2.5 2.5" opacity="0.75" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <path key={deg} d="M0,-29 Q3,-20 0,-12 Q-3,-20 0,-29 Z" fill={template.accentColor} opacity={deg % 60 === 0 ? 0.85 : 0.4} stroke="none" transform={`rotate(${deg})`} />
            ))}
            <circle r="5.5" fill={template.accentColor} stroke="none" />
            <circle r="2.5" fill={template.previewBg} stroke="none" />
          </g>
          {/* Bottom scalloped alpana festoon */}
          <g transform="translate(120, 286)" opacity="0.62" stroke={template.accentColor} fill="none">
            <path d="M-78,0 Q-58,-18 -39,0 Q-20,-18 0,0 Q20,-18 39,0 Q58,-18 78,0" strokeWidth="1.3" />
            <circle cx="-58" cy="-9" r="2" fill={template.accentColor} stroke="none" />
            <circle cx="-19.5" cy="-9" r="2.5" fill={template.accentColor} stroke="none" />
            <circle cx="19.5" cy="-9" r="2.5" fill={template.accentColor} stroke="none" />
            <circle cx="58" cy="-9" r="2" fill={template.accentColor} stroke="none" />
            <line x1="-64" y1="6" x2="64" y2="6" strokeWidth="0.7" opacity="0.7" />
          </g>
        </svg>
      )}

      {/* 3. ISLAMIC CRESCENT & HANGING LANTERNS */}
      {template.layout === 'crescent-islamic' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          {/* Outer lattice border */}
          <rect x="8" y="8" width="224" height="304" fill="none" stroke={template.accentColor} strokeWidth="1.2" opacity="0.45" />
          {/* Pointed Islamic ogee arch */}
          <path d="M18 302 L18 118 Q18 68 82 40 Q110 28 120 18 Q130 28 158 40 Q222 68 222 118 L222 302 Z" fill="none" stroke={template.accentColor} strokeWidth="1.5" opacity="0.75" />
          <path d="M26 294 L26 122 Q26 76 86 50 Q112 39 120 30 Q128 39 154 50 Q214 76 214 122 L214 294 Z" fill="none" stroke={template.accentColor} strokeWidth="0.6" strokeDasharray="3 3" opacity="0.48" />
          {/* Hanging lanterns left & right */}
          <g transform="translate(56, 56)" opacity="0.75" fill={template.accentColor} stroke={template.accentColor}>
            <line x1="0" y1="-16" x2="0" y2="10" strokeWidth="0.9" />
            <path d="M-6 14 L0 8 L6 14 L5 28 L-5 28 Z" opacity="0.82" strokeWidth="0.6" />
            <circle cx="0" cy="21" r="2.2" fill={template.previewBg} stroke="none" />
            <line x1="0" y1="28" x2="0" y2="36" strokeWidth="0.8" />
          </g>
          <g transform="translate(184, 56)" opacity="0.75" fill={template.accentColor} stroke={template.accentColor}>
            <line x1="0" y1="-16" x2="0" y2="14" strokeWidth="0.9" />
            <path d="M-6 18 L0 12 L6 18 L5 32 L-5 32 Z" opacity="0.82" strokeWidth="0.6" />
            <circle cx="0" cy="25" r="2.2" fill={template.previewBg} stroke="none" />
            <line x1="0" y1="32" x2="0" y2="40" strokeWidth="0.8" />
          </g>
          {/* Central Crescent & Star */}
          <g transform="translate(120, 62)" fill={template.accentColor}>
            <path d="M-2 -14 A15 15 0 1 0 13 8 A11.5 11.5 0 1 1 -2 -14 Z" opacity="0.9" />
            <polygon points="10,-8 12,-3 17,-3 13,0 14.5,5 10,2 5.5,5 7,0 3,-3 8,-3" opacity="0.95" />
          </g>
          {/* 8-point Girih corner stars */}
          {[[26, 286], [214, 286]].map(([sx, sy], i) => (
            <g key={i} transform={`translate(${sx}, ${sy})`} opacity="0.55" fill={template.accentColor}>
              <rect x="-5" y="-5" width="10" height="10" />
              <rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" />
              <circle r="2" fill={template.previewBg} />
            </g>
          ))}
        </svg>
      )}

      {/* 4. MARIGOLD HOLUD / LAYERED RIBBON */}
      {template.layout === 'layered-ribbon' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          {/* Top & bottom woven bands */}
          <rect x="0" y="0" width="240" height="24" fill={template.accentColor} opacity="0.22" />
          <rect x="0" y="296" width="240" height="24" fill={template.accentColor} opacity="0.22" />
          {/* Marigold garland swags */}
          <path d="M0 24 Q60 66 120 34 Q180 66 240 24" fill="none" stroke={template.accentColor} strokeWidth="2.2" opacity="0.65" />
          {[18, 38, 60, 82, 102, 120, 138, 158, 180, 202, 222].map((x, idx) => {
            const y = idx < 6
              ? 24 + Math.sin((idx / 5) * Math.PI) * 20
              : 24 + Math.sin(((idx - 5) / 5) * Math.PI) * 20;
            return (
              <g key={x} transform={`translate(${x}, ${y})`}>
                <circle r={idx === 5 ? 6.5 : 4.5} fill={idx % 2 === 0 ? template.accentColor : '#F59E0B'} opacity="0.88" />
                <circle r={idx === 5 ? 2.4 : 1.7} fill="#FFF7D6" opacity="0.9" />
              </g>
            );
          })}
          {/* Inner framed ribbon mat */}
          <rect x="18" y="64" width="204" height="214" rx="8" fill={template.accentColor} opacity="0.05" stroke={template.accentColor} strokeWidth="1.2" />
          <rect x="24" y="70" width="192" height="202" rx="5" fill="none" stroke={template.accentColor} strokeWidth="0.6" strokeDasharray="3 3" opacity="0.55" />
          {/* Bottom lotus dots */}
          <g transform="translate(120, 290)" fill={template.accentColor} opacity="0.72">
            <circle cx="-24" cy="0" r="2.2" />
            <circle cx="-12" cy="0" r="3" />
            <circle cx="0" cy="0" r="4" />
            <circle cx="12" cy="0" r="3" />
            <circle cx="24" cy="0" r="2.2" />
          </g>
        </svg>
      )}

      {/* 5. BOTANICAL OLIVE WREATH OVAL */}
      {template.layout === 'botanical-oval' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
          <rect x="10" y="10" width="220" height="300" fill="none" stroke={template.accentColor} strokeWidth="0.7" opacity="0.3" />
          <ellipse cx="120" cy="160" rx="88" ry="126" fill={template.accentColor} opacity="0.04" stroke={template.accentColor} strokeWidth="1.4" />
          <ellipse cx="120" cy="160" rx="81" ry="119" fill="none" stroke={template.accentColor} strokeWidth="0.6" strokeDasharray="3 3" opacity="0.55" />
          {/* Left botanical leaf spray */}
          <g fill={template.accentColor} opacity="0.62">
            <ellipse cx="42" cy="108" rx="9" ry="4" transform="rotate(-38 42 108)" />
            <ellipse cx="34" cy="128" rx="10" ry="4" transform="rotate(-18 34 128)" />
            <ellipse cx="32" cy="150" rx="9" ry="3.8" transform="rotate(6 32 150)" />
            <ellipse cx="35" cy="174" rx="9.5" ry="4" transform="rotate(24 35 174)" />
            <ellipse cx="43" cy="196" rx="8.5" ry="3.8" transform="rotate(42 43 196)" />
          </g>
          {/* Right botanical leaf spray */}
          <g fill={template.accentColor} opacity="0.62">
            <ellipse cx="198" cy="108" rx="9" ry="4" transform="rotate(38 198 108)" />
            <ellipse cx="206" cy="128" rx="10" ry="4" transform="rotate(18 206 128)" />
            <ellipse cx="208" cy="150" rx="9" ry="3.8" transform="rotate(-6 208 150)" />
            <ellipse cx="205" cy="174" rx="9.5" ry="4" transform="rotate(-24 205 174)" />
            <ellipse cx="197" cy="196" rx="8.5" ry="3.8" transform="rotate(-42 197 196)" />
          </g>
          {/* Top & bottom berries */}
          <g fill={template.accentColor} opacity="0.72">
            <circle cx="120" cy="34" r="3" />
            <circle cx="111" cy="36" r="1.8" />
            <circle cx="129" cy="36" r="1.8" />
            <circle cx="120" cy="286" r="2.8" />
          </g>
        </svg>
      )}

      {/* 6. ART DECO GEOMETRIC LUXE */}
      {template.layout === 'geometric-luxe' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          {/* Stepped Art Deco corner brackets */}
          <rect x="10" y="10" width="220" height="300" fill="none" stroke={template.accentColor} strokeWidth="1.5" opacity="0.7" />
          <rect x="18" y="18" width="204" height="284" fill="none" stroke={template.accentColor} strokeWidth="0.7" opacity="0.5" />
          <polygon points="120,22 214,160 120,298 26,160" fill="none" stroke={template.accentColor} strokeWidth="0.85" opacity="0.34" />
          {/* Top Art Deco sunburst fan */}
          <g transform="translate(120, 44)" stroke={template.accentColor} opacity="0.55" strokeWidth="0.9">
            <line x1="0" y1="0" x2="-38" y2="-16" />
            <line x1="0" y1="0" x2="-24" y2="-24" />
            <line x1="0" y1="0" x2="0" y2="-28" />
            <line x1="0" y1="0" x2="24" y2="-24" />
            <line x1="0" y1="0" x2="38" y2="-16" />
            <circle cx="0" cy="0" r="4" fill={template.accentColor} />
          </g>
          {/* Corner angled braces */}
          <path d="M10 42 L42 10 M198 10 L230 42 M10 278 L42 310 M198 310 L230 278" stroke={template.accentColor} strokeWidth="1.3" opacity="0.65" />
          {/* Bottom diamond bar */}
          <g transform="translate(120, 282)" fill={template.accentColor} opacity="0.7">
            <line x1="-54" y1="0" x2="-12" y2="0" stroke={template.accentColor} strokeWidth="0.9" />
            <polygon points="0,-6 8,0 0,6 -8,0" />
            <line x1="12" y1="0" x2="54" y2="0" stroke={template.accentColor} strokeWidth="0.9" />
          </g>
        </svg>
      )}

      {/* 7. CLASSIC PARISIAN LETTERPRESS FRAME */}
      {template.layout === 'classic-frame' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          <rect x="10" y="10" width="220" height="300" fill="none" stroke={template.accentColor} strokeWidth="1.8" opacity="0.68" />
          <rect x="18" y="18" width="204" height="284" fill="none" stroke={template.accentColor} strokeWidth="0.7" opacity="0.52" />
          {/* Corner squares (Parisian miter) */}
          {[[10, 10], [218, 10], [10, 298], [218, 298]].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="12" height="12" fill={template.previewBg} stroke={template.accentColor} strokeWidth="1.2" opacity="0.78" />
          ))}
          {/* Embossed wax monogram ring at top */}
          <circle cx="120" cy="54" r="18" fill={template.accentColor} opacity="0.14" stroke={template.accentColor} strokeWidth="1.1" />
          <circle cx="120" cy="54" r="14" fill="none" stroke={template.accentColor} strokeWidth="0.6" strokeDasharray="2 2" opacity="0.65" />
          <text x="120" y="59" textAnchor="middle" fill={template.accentColor} fontSize="12" fontWeight="700" style={{ fontFamily: font.headingFont }}>
            {monogram}
          </text>
        </svg>
      )}

      {/* 8. FESTIVE CELEBRATION CONFETTI & BUNTING */}
      {template.layout === 'festive-confetti' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
          {/* Bunting string */}
          <path d="M0 24 Q120 56 240 24" fill="none" stroke={template.accentColor} strokeWidth="1.2" opacity="0.55" />
          <polygon points="24,29 44,33 32,52" fill={template.accentColor} opacity="0.75" />
          <polygon points="62,36 82,39 71,59" fill="#F59E0B" opacity="0.72" />
          <polygon points="104,40 124,40 114,61" fill="#0E7C86" opacity="0.7" />
          <polygon points="146,39 166,37 156,58" fill="#F43F5E" opacity="0.68" />
          <polygon points="188,34 208,30 200,51" fill="#F59E0B" opacity="0.72" />
          {/* Inner celebration frame */}
          <rect x="20" y="76" width="200" height="196" rx="14" fill={dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.68)'} stroke={template.accentColor} strokeWidth="1.2" opacity="0.75" />
          {/* Confetti pops */}
          <circle cx="38" cy="284" r="6" fill="#F59E0B" opacity="0.75" />
          <circle cx="198" cy="278" r="7" fill={template.accentColor} opacity="0.68" />
          <rect x="74" y="286" width="12" height="5" rx="2.5" transform="rotate(-20 80 288)" fill="#0E7C86" opacity="0.65" />
          <rect x="150" y="284" width="11" height="5" rx="2.5" transform="rotate(22 155 286)" fill="#F43F5E" opacity="0.65" />
          <circle cx="118" cy="292" r="3.5" fill={template.accentColor} opacity="0.55" />
        </svg>
      )}

      {/* 9. VINTAGE AIRMAIL POSTCARD STAMP */}
      {template.layout === 'stamp-vintage' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          {/* Perforated postage border */}
          <rect x="10" y="10" width="220" height="300" fill="none" stroke={template.accentColor} strokeWidth="1.8" strokeDasharray="5 5" opacity="0.7" />
          <rect x="18" y="18" width="204" height="284" fill="none" stroke={template.accentColor} strokeWidth="0.7" opacity="0.48" />
          {/* Circular Postmark Cancellation Seal */}
          <g transform="translate(182, 54)" opacity="0.62" stroke={template.accentColor} fill="none">
            <circle r="21" strokeWidth="1.1" />
            <circle r="15" strokeWidth="0.7" strokeDasharray="2 2" />
            <line x1="-18" y1="-3" x2="18" y2="-3" strokeWidth="0.6" />
            <line x1="-18" y1="3" x2="18" y2="3" strokeWidth="0.6" />
            <path d="M-40 -5 Q-32 -9 -24 -5 M-40 1 Q-32 -3 -24 1 M-40 7 Q-32 3 -24 7" strokeWidth="0.8" />
          </g>
          {/* Ruled postal lines bottom */}
          <g stroke={template.accentColor} opacity="0.28" strokeWidth="0.8">
            <line x1="42" y1="266" x2="198" y2="266" />
            <line x1="58" y1="278" x2="182" y2="278" />
          </g>
        </svg>
      )}

      {/* 10. MODERN SPLIT SPINE */}
      {template.layout === 'split-modern' && (
        <>
          <div
            className="absolute inset-y-0 left-0 w-[26%] pointer-events-none flex flex-col justify-between items-center py-5"
            style={{ backgroundColor: template.accentColor, color: accentFg }}
          >
            <span className="text-[11px] font-bold tracking-[0.16em]" style={{ fontFamily: font.headingFont }}>
              {monogram}
            </span>
            <span
              className="text-[10px] font-semibold tracking-[0.14em] uppercase opacity-90"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              {dateText}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="absolute top-5 right-5 w-10 h-10 rounded-full border pointer-events-none"
            style={{ borderColor: `${template.accentColor}45` }}
          />
        </>
      )}

      {/* 11. BOLD BROADSHEET POSTER */}
      {template.layout === 'bold-poster' && (
        <>
          <div
            className="absolute top-0 inset-x-0 h-[14%] pointer-events-none flex items-center justify-between px-4"
            style={{ backgroundColor: template.accentColor, color: accentFg }}
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] truncate">
              {eyebrow}
            </span>
            <span className="text-[11px] font-mono font-bold shrink-0 opacity-90">
              ✦
            </span>
          </div>
          <div
            className="absolute bottom-0 inset-x-0 h-[11%] border-t pointer-events-none flex items-center justify-center"
            style={{ borderColor: `${template.accentColor}35`, backgroundColor: `${template.accentColor}14` }}
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: template.textColor }}>
              {rsvpLabel}
            </span>
          </div>
        </>
      )}

      {/* 12. SCALLOPED ADMISSION TICKET */}
      {template.layout === 'scalloped-ticket' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          <path
            d="M16 14 L224 14 L224 144 A14 14 0 0 0 224 176 L224 306 L16 306 L16 176 A14 14 0 0 0 16 144 Z"
            fill={template.accentColor}
            fillOpacity="0.06"
            stroke={template.accentColor}
            strokeWidth="1.6"
          />
          <path
            d="M24 22 L216 22 L216 144 A20 20 0 0 0 216 176 L216 298 L24 298 L24 176 A20 20 0 0 0 24 144 Z"
            fill="none"
            stroke={template.accentColor}
            strokeWidth="0.7"
            strokeDasharray="3 3"
            opacity="0.65"
          />
          <line x1="34" y1="242" x2="206" y2="242" stroke={template.accentColor} strokeWidth="0.9" strokeDasharray="4 4" opacity="0.65" />
          <g transform="translate(120, 48)" fill={template.accentColor} opacity="0.85">
            <polygon points="0,-7 2,-2 7,-2 3,1 4.5,6 0,3 -4.5,6 -3,1 -7,-2 -2,-2" />
          </g>
          <g transform="translate(120, 269)" fill={template.accentColor} opacity="0.55">
            <rect x="-34" y="-6" width="2" height="12" />
            <rect x="-29" y="-6" width="4" height="12" />
            <rect x="-22" y="-6" width="1.5" height="12" />
            <rect x="-17" y="-6" width="3" height="12" />
            <rect x="-10" y="-6" width="2" height="12" />
            <rect x="-5" y="-6" width="5" height="12" />
            <rect x="3" y="-6" width="2" height="12" />
            <rect x="8" y="-6" width="4" height="12" />
            <rect x="15" y="-6" width="1.5" height="12" />
            <rect x="20" y="-6" width="3.5" height="12" />
            <rect x="27" y="-6" width="2" height="12" />
            <rect x="32" y="-6" width="2" height="12" />
          </g>
        </svg>
      )}

      {/* 13. ROYAL MEDALLION CREST */}
      {template.layout === 'royal-medallion' && (
        <svg viewBox="0 0 240 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
          <rect x="10" y="10" width="220" height="300" fill="none" stroke={template.accentColor} strokeWidth="1.5" opacity="0.72" />
          <rect x="16" y="16" width="208" height="288" fill="none" stroke={template.accentColor} strokeWidth="0.6" strokeDasharray="3 3" opacity="0.52" />
          {/* Top royal lotus medallion */}
          <g transform="translate(120, 62)" stroke={template.accentColor} fill="none">
            <circle r="24" strokeWidth="1.3" opacity="0.82" />
            <circle r="19" fill={template.accentColor} fillOpacity="0.12" strokeWidth="0.8" />
            <polygon points="0,-29 6,-19 -6,-19" fill={template.accentColor} stroke="none" opacity="0.8" />
            <polygon points="0,29 6,19 -6,19" fill={template.accentColor} stroke="none" opacity="0.8" />
            <polygon points="-29,0 -19,6 -19,-6" fill={template.accentColor} stroke="none" opacity="0.8" />
            <polygon points="29,0 19,6 19,-6" fill={template.accentColor} stroke="none" opacity="0.8" />
          </g>
          <text
            x="120"
            y="67"
            textAnchor="middle"
            fill={template.textColor}
            fontSize="12"
            fontWeight="700"
            style={{ fontFamily: font.headingFont }}
          >
            {monogram}
          </text>
          {/* Ornamental corner L-scrolls */}
          {[[22, 22, 0], [218, 22, 90], [218, 298, 180], [22, 298, 270]].map(([cx, cy, rot], idx) => (
            <path
              key={idx}
              transform={`translate(${cx}, ${cy}) rotate(${rot})`}
              d="M0 16 L0 0 L16 0 M5 12 L5 5 L12 5"
              fill="none"
              stroke={template.accentColor}
              strokeWidth="1.1"
              opacity="0.7"
            />
          ))}
          <line x1="56" y1="280" x2="184" y2="280" stroke={template.accentColor} strokeWidth="0.9" opacity="0.6" />
          <circle cx="120" cy="280" r="3" fill={template.accentColor} opacity="0.8" />
        </svg>
      )}

      {/* TYPOGRAPHY LAYER */}
      {template.layout === 'split-modern' ? (
        <div className="relative z-10 h-full flex flex-col justify-center pl-[29%] pr-2 text-left">
          <span
            className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-bold uppercase tracking-[0.14em] mb-2`}
            style={{ color: template.accentColor }}
          >
            {eyebrow}
          </span>
          <h4
            className={`${compact ? 'text-[17px] leading-snug' : 'text-3xl sm:text-4xl leading-tight'} font-bold mb-3`}
            style={{ fontFamily: font.headingFont, color: template.textColor }}
          >
            {headline}
          </h4>
          <div className="w-10 h-[1.5px] mb-3" style={{ backgroundColor: template.accentColor }} />
          <p className={`${compact ? 'text-[11px]' : 'text-xs sm:text-sm'} font-semibold`} style={{ color: template.textColor }}>
            {dateText}
          </p>
          <p className={`${compact ? 'text-[10px]' : 'text-xs'} mt-1`} style={{ color: template.mutedColor }}>
            {venue}
          </p>
        </div>
      ) : template.layout === 'minimal-editorial' ? (
        /* Refined Swiss Editorial layout */
        <div className="relative z-10 h-full flex flex-col justify-between text-left px-1">
          <div className="flex items-center justify-between pb-2.5 border-b" style={{ borderColor: `${template.accentColor}45` }}>
            <span className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-bold uppercase tracking-[0.14em]`} style={{ color: template.accentColor }}>
              {eyebrow}
            </span>
            <span className="text-[10px] font-mono tabular-nums font-semibold" style={{ color: template.mutedColor }}>
              {monogram}
            </span>
          </div>

          <div className="my-auto py-2">
            <h4
              className={`${compact ? 'text-xl leading-tight' : 'text-3xl sm:text-4xl leading-[1.15]'} font-bold mb-2.5`}
              style={{ fontFamily: font.headingFont, textWrap: 'balance', color: template.textColor }}
            >
              {headline}
            </h4>
            <p className={`${compact ? 'text-[10px]' : 'text-xs'}`} style={{ color: template.mutedColor }}>
              {rsvpLabel}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2.5 border-t" style={{ borderColor: `${template.accentColor}45` }}>
            <div>
              <span className="block text-[9px] uppercase tracking-[0.14em]" style={{ color: template.mutedColor }}>
                {isBn ? 'তারিখ' : 'Date'}
              </span>
              <span className={`${compact ? 'text-[10px]' : 'text-xs'} font-semibold`} style={{ color: template.textColor }}>
                {dateText}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[9px] uppercase tracking-[0.14em]" style={{ color: template.mutedColor }}>
                {isBn ? 'স্থান' : 'Venue'}
              </span>
              <span className={`${compact ? 'text-[10px]' : 'text-xs'} font-semibold truncate block`} style={{ color: template.textColor }}>
                {venue}
              </span>
            </div>
          </div>
        </div>
      ) : template.layout === 'bold-poster' ? (
        <div className="relative z-10 h-full flex flex-col justify-center text-left px-2 pt-[16%] pb-[13%]">
          <h4
            className={`${compact ? 'text-xl leading-[1.18]' : 'text-4xl sm:text-5xl leading-[1.1]'} font-bold mb-3`}
            style={{ fontFamily: font.headingFont, textWrap: 'balance', color: template.textColor }}
          >
            {headline}
          </h4>
          <div className="w-12 h-[2px] mb-3" style={{ backgroundColor: template.accentColor }} />
          <p className={`${compact ? 'text-[11px]' : 'text-sm'} font-bold`} style={{ color: template.textColor }}>
            {dateText}
          </p>
          <p className={`${compact ? 'text-[10px]' : 'text-xs'} mt-1`} style={{ color: template.mutedColor }}>
            {venue}
          </p>
        </div>
      ) : (
        /* Centered heirloom composition with delicate crest divider */
        <div
          className={`relative z-10 h-full flex flex-col items-center justify-center text-center px-3 ${
            template.layout === 'alpona-bengali'
              ? 'pt-12 pb-6'
              : template.layout === 'crescent-islamic'
              ? 'pt-10 pb-4'
              : template.layout === 'royal-medallion'
              ? 'pt-14 pb-6'
              : template.layout === 'scalloped-ticket'
              ? 'pt-6 pb-12'
              : template.layout === 'classic-frame'
              ? 'pt-10 pb-3'
              : template.layout === 'layered-ribbon'
              ? 'pt-8 pb-4'
              : template.layout === 'festive-confetti'
              ? 'pt-10 pb-5'
              : 'pt-2 pb-2'
          }`}
        >
          <span
            className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-bold uppercase tracking-[0.14em] mb-2`}
            style={{ color: template.accentColor }}
          >
            {eyebrow}
          </span>
          <h4
            className={`${compact ? 'text-[17px] leading-snug' : 'text-3xl sm:text-4xl leading-tight'} font-bold mb-2.5 max-w-[92%]`}
            style={{ fontFamily: font.headingFont, textWrap: 'balance', color: template.textColor }}
          >
            {headline}
          </h4>

          {/* Ornamental hairline diamond divider */}
          <div className="flex items-center justify-center gap-2 mb-2.5 w-20">
            <span className="flex-1 h-px opacity-75" style={{ backgroundColor: template.accentColor }} />
            <span
              className="w-1.5 h-1.5 rotate-45 shrink-0"
              style={{ backgroundColor: template.accentColor }}
            />
            <span className="flex-1 h-px opacity-75" style={{ backgroundColor: template.accentColor }} />
          </div>

          <p
            className={`${compact ? 'text-[11px]' : 'text-xs sm:text-sm'} font-semibold`}
            style={{ color: template.textColor }}
          >
            {dateText}
          </p>
          <p
            className={`${compact ? 'text-[10px]' : 'text-xs'} mt-0.5 max-w-[90%] truncate`}
            style={{ color: template.mutedColor }}
          >
            {venue}
          </p>
        </div>
      )}
    </div>
  );
});

TemplatePreviewArt.displayName = 'TemplatePreviewArt';
