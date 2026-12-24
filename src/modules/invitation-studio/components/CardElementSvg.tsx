import React from 'react';
import { CardShapeKind } from '../types';

interface CardElementSvgProps {
  kind: CardShapeKind;
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
}

export const CardElementSvg: React.FC<CardElementSvgProps> = ({
  kind,
  strokeColor = '#0F766E',
  fillColor = 'none',
  strokeWidth = 2,
}) => {
  const solidFill = fillColor === 'none' || !fillColor ? strokeColor : fillColor;

  switch (kind) {
    // ── LOVE & HEARTS ──
    case 'heart':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path
            d="M50 86 C20 66, 8 46, 8 30 C8 16, 19 8, 31 8 C39 8, 46 13, 50 20 C54 13, 61 8, 69 8 C81 8, 92 16, 92 30 C92 46, 80 66, 50 86 Z"
            fill={solidFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth * 0.5}
          />
        </svg>
      );
    case 'heart-outline':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path
            d="M50 86 C20 66, 10 46, 10 31 C10 18, 20 10, 32 10 C40 10, 46 15, 50 22 C54 15, 60 10, 68 10 C80 10, 90 18, 90 31 C90 46, 80 66, 50 86 Z"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={Math.max(2, strokeWidth)}
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'double-heart':
      return (
        <svg viewBox="0 0 120 90" className="w-full h-full">
          <path
            d="M44 74 C22 59, 12 44, 12 31 C12 20, 20 14, 29 14 C35 14, 41 18, 44 23 C47 18, 53 14, 59 14 C68 14, 76 20, 76 31 C76 44, 66 59, 44 74 Z"
            fill={solidFill}
            opacity="0.88"
          />
          <path
            d="M78 78 C60 66, 51 52, 51 41 C51 32, 58 26, 66 26 C71 26, 75 29, 78 34 C81 29, 85 26, 90 26 C98 26, 105 32, 105 41 C105 52, 96 66, 78 78 Z"
            fill={fillColor === 'none' ? '#FFF8F0' : fillColor}
            stroke={strokeColor}
            strokeWidth={Math.max(2, strokeWidth)}
          />
        </svg>
      );
    case 'heart-arrow':
      return (
        <svg viewBox="0 0 120 90" className="w-full h-full">
          <line x1="8" y1="74" x2="108" y2="18" stroke={strokeColor} strokeWidth={Math.max(2, strokeWidth)} strokeLinecap="round" />
          <polygon points="112,15 98,17 104,28" fill={strokeColor} />
          <path d="M12 68 L6 75 M18 65 L12 72 M10 76 L20 79 M16 72 L24 75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M60 72 C40 58, 30 43, 30 31 C30 21, 38 15, 47 15 C53 15, 57 19, 60 24 C63 19, 67 15, 73 15 C82 15, 90 21, 90 31 C90 43, 80 58, 60 72 Z"
            fill={solidFill}
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'heart-wreath':
      return (
        <svg viewBox="0 0 120 110" className="w-full h-full">
          <path
            d="M60 98 C24 76, 12 52, 12 34 C12 18, 25 8, 39 8 C48 8, 55 13, 60 21 C65 13, 72 8, 81 8 C95 8, 108 18, 108 34 C108 52, 96 76, 60 98 Z"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={Math.max(1.5, strokeWidth * 0.9)}
            strokeDasharray="6 4"
          />
          <circle cx="24" cy="22" r="4" fill={strokeColor} />
          <circle cx="96" cy="22" r="4" fill={strokeColor} />
          <circle cx="18" cy="48" r="3.5" fill={strokeColor} />
          <circle cx="102" cy="48" r="3.5" fill={strokeColor} />
          <circle cx="36" cy="78" r="3.5" fill={strokeColor} />
          <circle cx="84" cy="78" r="3.5" fill={strokeColor} />
          <circle cx="60" cy="96" r="4.5" fill={strokeColor} />
        </svg>
      );
    case 'ring-pair':
      return (
        <svg viewBox="0 0 120 80" className="w-full h-full">
          <circle cx="46" cy="44" r="24" fill="none" stroke={strokeColor} strokeWidth={Math.max(2.5, strokeWidth * 1.4)} />
          <circle cx="74" cy="44" r="24" fill="none" stroke={strokeColor} strokeWidth={Math.max(2.5, strokeWidth * 1.4)} opacity="0.85" />
          <polygon points="46,10 53,18 46,24 39,18" fill={solidFill} stroke={strokeColor} strokeWidth="1.2" />
        </svg>
      );
    case 'infinity-love':
      return (
        <svg viewBox="0 0 140 60" className="w-full h-full">
          <path
            d="M36 46 C18 46, 10 38, 10 30 C10 22, 18 14, 36 14 C54 14, 62 30, 70 30 C78 30, 86 14, 104 14 C122 14, 130 22, 130 30 C130 38, 122 46, 104 46 C86 46, 78 30, 70 30 C62 30, 54 46, 36 46 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth={Math.max(2.5, strokeWidth * 1.3)}
            strokeLinecap="round"
          />
          <path d="M70 24 C67 19, 61 19, 61 24 C61 29, 70 34, 70 34 C70 34, 79 29, 79 24 C79 19, 73 19, 70 24 Z" fill={solidFill} />
        </svg>
      );

    // ── FRAMES ──
    case 'arch-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M12 308 L12 108 A108 96 0 0 1 228 108 L228 308 Z"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <path
            d="M20 300 L20 112 A100 88 0 0 1 220 112 L220 300 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth={Math.max(0.8, strokeWidth * 0.45)}
            strokeDasharray="4 4"
            opacity="0.7"
          />
        </svg>
      );
    case 'mughal-arch':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M16 306 L16 118 C16 86, 48 68, 76 58 C96 50, 110 34, 120 16 C130 34, 144 50, 164 58 C192 68, 224 86, 224 118 L224 306 Z"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <path
            d="M26 296 L26 122 C26 96, 54 78, 82 68 C100 60, 112 46, 120 32 C128 46, 140 60, 158 68 C186 78, 214 96, 214 122 L214 296 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth={Math.max(0.8, strokeWidth * 0.5)}
            opacity="0.7"
          />
        </svg>
      );
    case 'rect-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <rect x="8" y="8" width="224" height="304" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
          <rect x="16" y="16" width="208" height="288" fill="none" stroke={strokeColor} strokeWidth={Math.max(0.7, strokeWidth * 0.45)} opacity="0.6" />
        </svg>
      );
    case 'oval-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <ellipse cx="120" cy="160" rx="108" ry="148" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
          <ellipse cx="120" cy="160" rx="100" ry="140" fill="none" stroke={strokeColor} strokeWidth={Math.max(0.7, strokeWidth * 0.45)} opacity="0.55" />
        </svg>
      );
    case 'circle-frame':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <circle cx="60" cy="60" r="52" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
          <circle cx="60" cy="60" r="46" fill="none" stroke={strokeColor} strokeWidth={Math.max(0.7, strokeWidth * 0.5)} strokeDasharray="3 3" opacity="0.7" />
        </svg>
      );
    case 'diamond-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <rect x="10" y="10" width="220" height="300" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
          <polygon points="120,16 224,160 120,304 16,160" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={Math.max(0.8, strokeWidth * 0.6)} opacity="0.75" />
        </svg>
      );
    case 'scalloped-frame':
      return (
        <svg viewBox="0 0 200 240" className="w-full h-full" preserveAspectRatio="none">
          <rect x="14" y="14" width="172" height="212" rx="34" ry="34" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
          <rect x="24" y="24" width="152" height="192" rx="26" ry="26" fill="none" stroke={strokeColor} strokeWidth={Math.max(0.8, strokeWidth * 0.5)} strokeDasharray="6 4" opacity="0.75" />
        </svg>
      );
    case 'hexagon':
      return (
        <svg viewBox="0 0 120 110" className="w-full h-full">
          <polygon points="60,6 108,32 108,78 60,104 12,78 12,32" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
          <polygon points="60,14 100,36 100,74 60,96 20,74 20,36" fill="none" stroke={strokeColor} strokeWidth={Math.max(0.7, strokeWidth * 0.45)} opacity="0.6" />
        </svg>
      );
    case 'octagon':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <rect x="24" y="24" width="72" height="72" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
          <rect x="24" y="24" width="72" height="72" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} transform="rotate(45 60 60)" />
        </svg>
      );
    case 'ticket-frame':
      return (
        <svg viewBox="0 0 260 110" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M10 10 L250 10 L250 40 A15 15 0 0 0 250 70 L250 100 L10 100 L10 70 A15 15 0 0 0 10 40 Z"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <line x1="32" y1="22" x2="228" y2="22" stroke={strokeColor} strokeWidth="0.8" strokeDasharray="4 4" opacity="0.6" />
          <line x1="32" y1="88" x2="228" y2="88" stroke={strokeColor} strokeWidth="0.8" strokeDasharray="4 4" opacity="0.6" />
        </svg>
      );

    // ── FLORAL & CULTURAL ──
    case 'alpona-rosette':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <circle cx="60" cy="60" r="46" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
          <circle cx="60" cy="60" r="32" fill="none" stroke={strokeColor} strokeWidth={Math.max(1, strokeWidth * 0.7)} strokeDasharray="5 4" />
          <circle cx="60" cy="60" r="10" fill={solidFill} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M60 10 L66 28 L54 28 Z" fill={solidFill} transform={`rotate(${deg} 60 60)`} />
          ))}
        </svg>
      );
    case 'mandala':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <circle cx="60" cy="60" r="50" fill="none" stroke={strokeColor} strokeWidth={strokeWidth * 0.7} opacity="0.55" />
          <circle cx="60" cy="60" r="36" fill="none" stroke={strokeColor} strokeWidth={strokeWidth * 0.8} />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse key={deg} cx="60" cy="24" rx="8" ry="18" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth="1.2" transform={`rotate(${deg} 60 60)`} />
          ))}
          <circle cx="60" cy="60" r="12" fill={solidFill} />
        </svg>
      );
    case 'floral-wreath':
      return (
        <svg viewBox="0 0 140 140" className="w-full h-full">
          <circle cx="70" cy="70" r="50" fill="none" stroke={strokeColor} strokeWidth="1.6" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 70 70)`}>
              <ellipse cx="70" cy="14" rx="4.5" ry="9" fill={solidFill} opacity="0.72" transform="rotate(-24 70 14)" />
              <ellipse cx="76" cy="20" rx="3.5" ry="7" fill={solidFill} opacity="0.5" transform="rotate(30 76 20)" />
            </g>
          ))}
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 120 90" className="w-full h-full">
          <path d="M60 12 C72 34, 72 56, 60 72 C48 56, 48 34, 60 12 Z" fill={solidFill} />
          <path d="M60 72 C42 62, 30 42, 32 22 C46 32, 54 50, 60 72 Z" fill={solidFill} opacity="0.78" />
          <path d="M60 72 C78 62, 90 42, 88 22 C74 32, 66 50, 60 72 Z" fill={solidFill} opacity="0.78" />
          <path d="M60 72 C32 72, 14 58, 12 40 C30 42, 46 54, 60 72 Z" fill={solidFill} opacity="0.55" />
          <path d="M60 72 C88 72, 106 58, 108 40 C90 42, 74 54, 60 72 Z" fill={solidFill} opacity="0.55" />
          <line x1="22" y1="78" x2="98" y2="78" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'crescent':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <path d="M68 20 A40 40 0 1 0 96 86 A32 32 0 1 1 68 20 Z" fill={solidFill} stroke={strokeColor} strokeWidth={strokeWidth * 0.5} />
          <polygon points="92,28 95,37 104,37 97,42 100,51 92,46 84,51 87,42 80,37 89,37" fill={solidFill} />
        </svg>
      );
    case 'mosque-dome':
      return (
        <svg viewBox="0 0 140 110" className="w-full h-full">
          <line x1="70" y1="6" x2="70" y2="18" stroke={strokeColor} strokeWidth="2.4" />
          <circle cx="70" cy="8" r="3" fill={strokeColor} />
          <path d="M26 76 C26 42, 52 24, 70 16 C88 24, 114 42, 114 76 Z" fill={solidFill} opacity="0.88" />
          <rect x="20" y="76" width="100" height="22" rx="2" fill={solidFill} />
          <path d="M56 98 L56 84 A14 14 0 0 1 84 84 L84 98 Z" fill="#FFFFFF" opacity="0.35" />
        </svg>
      );
    case 'leaf-sprig':
      return (
        <svg viewBox="0 0 120 80" className="w-full h-full">
          <path d="M12 64 Q58 34 108 16" fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M36 48 C28 36, 32 22, 42 20 C46 32, 44 42, 36 48 Z" fill={solidFill} opacity="0.8" />
          <path d="M62 34 C56 22, 62 10, 72 10 C74 22, 70 30, 62 34 Z" fill={solidFill} opacity="0.72" />
          <path d="M48 44 C56 54, 68 56, 74 48 C64 42, 56 42, 48 44 Z" fill={solidFill} opacity="0.65" />
          <path d="M78 28 C86 38, 96 38, 102 30 C94 26, 86 26, 78 28 Z" fill={solidFill} opacity="0.75" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 120 90" className="w-full h-full">
          <path d="M60 46 C44 16, 12 10, 14 34 C16 52, 42 54, 60 46 Z" fill={solidFill} opacity="0.9" />
          <path d="M60 46 C76 16, 108 10, 106 34 C104 52, 78 54, 60 46 Z" fill={solidFill} opacity="0.9" />
          <path d="M60 48 C42 50, 26 62, 32 76 C38 86, 54 74, 60 48 Z" fill={solidFill} opacity="0.7" />
          <path d="M60 48 C78 50, 94 62, 88 76 C82 86, 66 74, 60 48 Z" fill={solidFill} opacity="0.7" />
          <rect x="57.5" y="26" width="5" height="44" rx="2.5" fill={strokeColor} />
        </svg>
      );
    case 'corner-flourish':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path d="M10 90 L10 26 C10 16, 16 10, 26 10 L90 10" fill="none" stroke={strokeColor} strokeWidth={Math.max(2, strokeWidth)} />
          <path d="M22 68 C22 36, 36 22, 68 22" fill="none" stroke={strokeColor} strokeWidth="1.4" opacity="0.8" />
          <polygon points="18,10 26,18 18,26 10,18" fill={solidFill} />
        </svg>
      );

    // ── CELEBRATION & ACCENTS ──
    case 'crown':
      return (
        <svg viewBox="0 0 120 80" className="w-full h-full">
          <path d="M12 64 L16 24 L42 42 L60 12 L78 42 L104 24 L108 64 Z" fill={solidFill} stroke={strokeColor} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="12" y="64" width="96" height="8" rx="3" fill={strokeColor} />
          <circle cx="16" cy="20" r="4" fill={strokeColor} />
          <circle cx="60" cy="10" r="4.5" fill={strokeColor} />
          <circle cx="104" cy="20" r="4" fill={strokeColor} />
        </svg>
      );
    case 'wax-seal':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path d="M50 6 C60 8, 68 6, 76 14 C86 22, 92 32, 92 46 C94 60, 88 74, 78 82 C66 92, 50 95, 36 90 C22 86, 10 74, 8 56 C6 40, 12 24, 24 14 C32 8, 42 6, 50 6 Z" fill={solidFill} />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.65" />
          <path d="M50 63 C38 54, 34 45, 34 39 C34 33, 39 30, 44 30 C47 30, 49 32, 50 35 C51 32, 53 30, 56 30 C61 30, 66 33, 66 39 C66 45, 62 54, 50 63 Z" fill="#FFFFFF" opacity="0.88" />
        </svg>
      );
    case 'ribbon-banner':
      return (
        <svg viewBox="0 0 260 60" className="w-full h-full" preserveAspectRatio="none">
          <polygon points="8,16 42,16 42,50 8,50 22,33" fill={solidFill} opacity="0.72" />
          <polygon points="252,16 218,16 218,50 252,50 238,33" fill={solidFill} opacity="0.72" />
          <rect x="34" y="8" width="192" height="38" rx="4" fill={solidFill} stroke={strokeColor} strokeWidth="1.4" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 120 70" className="w-full h-full">
          <path d="M56 34 C38 10, 10 12, 16 32 C20 46, 44 42, 56 34 Z" fill={solidFill} opacity="0.9" />
          <path d="M64 34 C82 10, 110 12, 104 32 C100 46, 76 42, 64 34 Z" fill={solidFill} opacity="0.9" />
          <path d="M56 36 L34 64 L46 60 L60 40 L74 60 L86 64 L64 36 Z" fill={solidFill} opacity="0.72" />
          <circle cx="60" cy="34" r="8" fill={strokeColor} />
        </svg>
      );
    case 'sparkle-cluster':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path d="M50 8 Q54 44 90 48 Q54 52 50 88 Q46 52 10 48 Q46 44 50 8 Z" fill={solidFill} />
          <path d="M22 14 Q24 24 34 26 Q24 28 22 38 Q20 28 10 26 Q20 24 22 14 Z" fill={solidFill} opacity="0.8" />
          <path d="M80 62 Q82 70 90 72 Q82 74 80 82 Q78 74 70 72 Q78 70 80 62 Z" fill={solidFill} opacity="0.8" />
        </svg>
      );
    case 'burst-star':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon
            points="50,4 58,28 80,14 68,38 94,42 70,56 84,80 58,68 50,94 42,68 16,80 30,56 6,42 32,38 20,14 42,28"
            fill={solidFill}
          />
        </svg>
      );
    case 'gift-box':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <rect x="16" y="42" width="68" height="46" rx="4" fill={solidFill} opacity="0.85" />
          <rect x="10" y="28" width="80" height="16" rx="3" fill={solidFill} />
          <rect x="44" y="28" width="12" height="60" fill="#FFFFFF" opacity="0.45" />
          <path d="M50 28 C36 8, 22 12, 32 28 Z" fill="none" stroke={strokeColor} strokeWidth="4" />
          <path d="M50 28 C64 8, 78 12, 68 28 Z" fill="none" stroke={strokeColor} strokeWidth="4" />
        </svg>
      );
    case 'balloon':
      return (
        <svg viewBox="0 0 80 120" className="w-full h-full">
          <ellipse cx="40" cy="40" rx="28" ry="34" fill={solidFill} />
          <ellipse cx="30" cy="28" rx="6" ry="12" fill="#FFFFFF" opacity="0.3" transform="rotate(-18 30 28)" />
          <polygon points="36,74 44,74 40,80" fill={solidFill} />
          <path d="M40 80 Q32 94 42 104 Q48 112 38 118" fill="none" stroke={strokeColor} strokeWidth="1.8" />
        </svg>
      );
    case 'pill-tag':
      return (
        <svg viewBox="0 0 220 60" className="w-full h-full" preserveAspectRatio="none">
          <rect x="6" y="6" width="208" height="48" rx="24" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={Math.max(2, strokeWidth)} />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="44" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
        </svg>
      );

    // ── DIVIDERS ──
    case 'divider':
      return (
        <svg viewBox="0 0 200 20" className="w-full h-full" preserveAspectRatio="none">
          <line x1="0" y1="10" x2="84" y2="10" stroke={strokeColor} strokeWidth={strokeWidth} />
          <polygon points="100,3 107,10 100,17 93,10" fill={strokeColor} />
          <line x1="116" y1="10" x2="200" y2="10" stroke={strokeColor} strokeWidth={strokeWidth} />
        </svg>
      );
    case 'divider-heart':
      return (
        <svg viewBox="0 0 220 28" className="w-full h-full" preserveAspectRatio="none">
          <line x1="4" y1="14" x2="90" y2="14" stroke={strokeColor} strokeWidth={strokeWidth} />
          <path d="M110 22 C102 16, 98 11, 98 8 C98 4, 102 2, 105 2 C107 2, 109 4, 110 6 C111 4, 113 2, 115 2 C118 2, 122 4, 122 8 C122 11, 118 16, 110 22 Z" fill={solidFill} />
          <line x1="130" y1="14" x2="216" y2="14" stroke={strokeColor} strokeWidth={strokeWidth} />
        </svg>
      );
    case 'divider-ornate':
      return (
        <svg viewBox="0 0 240 30" className="w-full h-full" preserveAspectRatio="none">
          <path d="M4 15 Q40 4 76 15 T104 15" fill="none" stroke={strokeColor} strokeWidth={Math.max(1.4, strokeWidth * 0.8)} />
          <polygon points="120,4 130,15 120,26 110,15" fill={solidFill} />
          <circle cx="102" cy="15" r="2.6" fill={strokeColor} />
          <circle cx="138" cy="15" r="2.6" fill={strokeColor} />
          <path d="M136 15 Q164 26 200 15 T236 15" fill="none" stroke={strokeColor} strokeWidth={Math.max(1.4, strokeWidth * 0.8)} />
        </svg>
      );
    case 'star':
    default:
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon
            points="50,6 63,36 95,38 71,59 78,91 50,74 22,91 29,59 5,38 37,36"
            fill={solidFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth * 0.5}
          />
        </svg>
      );
  }
};
