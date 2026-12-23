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
  switch (kind) {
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
    case 'rect-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <rect
            x="8"
            y="8"
            width="224"
            height="304"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <rect
            x="16"
            y="16"
            width="208"
            height="288"
            fill="none"
            stroke={strokeColor}
            strokeWidth={Math.max(0.7, strokeWidth * 0.45)}
            opacity="0.6"
          />
        </svg>
      );
    case 'oval-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <ellipse
            cx="120"
            cy="160"
            rx="108"
            ry="148"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <ellipse
            cx="120"
            cy="160"
            rx="100"
            ry="140"
            fill="none"
            stroke={strokeColor}
            strokeWidth={Math.max(0.7, strokeWidth * 0.45)}
            opacity="0.55"
          />
        </svg>
      );
    case 'diamond-frame':
      return (
        <svg viewBox="0 0 240 320" className="w-full h-full" preserveAspectRatio="none">
          <rect
            x="10"
            y="10"
            width="220"
            height="300"
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <polygon
            points="120,16 224,160 120,304 16,160"
            fill={fillColor || 'none'}
            stroke={strokeColor}
            strokeWidth={Math.max(0.8, strokeWidth * 0.6)}
            opacity="0.7"
          />
        </svg>
      );
    case 'alpona-rosette':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <circle cx="60" cy="60" r="46" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
          <circle cx="60" cy="60" r="32" fill="none" stroke={strokeColor} strokeWidth={Math.max(1, strokeWidth * 0.7)} strokeDasharray="5 4" />
          <circle cx="60" cy="60" r="10" fill={fillColor === 'none' ? strokeColor : fillColor} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M60 10 L66 28 L54 28 Z"
              fill={fillColor === 'none' ? strokeColor : fillColor}
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
        </svg>
      );
    case 'crescent':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <path
            d="M68 20 A40 40 0 1 0 96 86 A32 32 0 1 1 68 20 Z"
            fill={fillColor === 'none' ? strokeColor : fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth * 0.5}
          />
          <polygon
            points="92,28 95,37 104,37 97,42 100,51 92,46 84,51 87,42 80,37 89,37"
            fill={fillColor === 'none' ? strokeColor : fillColor}
          />
        </svg>
      );
    case 'divider':
      return (
        <svg viewBox="0 0 200 20" className="w-full h-full" preserveAspectRatio="none">
          <line x1="0" y1="10" x2="84" y2="10" stroke={strokeColor} strokeWidth={strokeWidth} />
          <polygon points="100,3 107,10 100,17 93,10" fill={strokeColor} />
          <line x1="116" y1="10" x2="200" y2="10" stroke={strokeColor} strokeWidth={strokeWidth} />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="44" fill={fillColor || 'none'} stroke={strokeColor} strokeWidth={strokeWidth} />
        </svg>
      );
    case 'star':
    default:
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon
            points="50,6 63,36 95,38 71,59 78,91 50,74 22,91 29,59 5,38 37,36"
            fill={fillColor === 'none' ? strokeColor : fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth * 0.5}
          />
        </svg>
      );
  }
};
