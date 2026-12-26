import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  MapPin,
  Clock,
  Phone,
  Share2,
  Check,
  ExternalLink,
  Copy,
  MailOpen,
  RotateCcw,
  CalendarPlus,
  Shirt,
  HeartHandshake,
  MessageCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PREMIUM_FONT_PAIRINGS } from '../constants/categories';
import { loadStudioFonts } from '../constants/studioAssets';
import {
  DigitalAnimationStyle,
  DigitalInvitationData,
  InvitationRsvp,
  StudioLanguage,
} from '../types';
import { getContrastTextColor } from '../utils/colorContrast';

interface DigitalInvitationRendererProps {
  data: DigitalInvitationData;
  lang: StudioLanguage;
  invitationId?: string;
  invitationTitle?: string;
  shareSlug?: string;
  shareUrl?: string;
  previewMode?: boolean;
  fullScreen?: boolean;
  forceEnvelope?: boolean;
  onEnvelopeStateChange?: (opened: boolean) => void;
  onSubmitRsvp?: (rsvp: Omit<InvitationRsvp, 'id' | 'submittedAt'>) => void | Promise<unknown>;
}

const ANIM_VARIANTS: Record<
  DigitalAnimationStyle,
  { initial: Record<string, number>; animate: Record<string, number>; duration: number }
> = {
  'royal-fade': { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, duration: 0.75 },
  'petal-float': { initial: { opacity: 0, y: 32, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, duration: 0.85 },
  'curtain-reveal': { initial: { opacity: 0, scale: 1.06 }, animate: { opacity: 1, scale: 1 }, duration: 0.8 },
  'sparkle-rise': { initial: { opacity: 0, y: 28, scale: 0.94 }, animate: { opacity: 1, y: 0, scale: 1 }, duration: 0.65 },
  'editorial-slide': { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, duration: 0.6 },
  'candle-glow': { initial: { opacity: 0, scale: 0.98 }, animate: { opacity: 1, scale: 1 }, duration: 0.95 },
};

const FLOATING_PETALS = [
  { left: '8%', delay: 0, dur: 9, size: 12 },
  { left: '22%', delay: 1.5, dur: 11, size: 10 },
  { left: '38%', delay: 0.7, dur: 10, size: 14 },
  { left: '54%', delay: 2.2, dur: 12, size: 11 },
  { left: '70%', delay: 0.3, dur: 9.5, size: 13 },
  { left: '84%', delay: 1.8, dur: 10.5, size: 10 },
];

export const DigitalInvitationRenderer: React.FC<DigitalInvitationRendererProps> = ({
  data,
  lang,
  invitationId,
  invitationTitle,
  shareSlug,
  shareUrl,
  previewMode = false,
  fullScreen = false,
  forceEnvelope,
  onEnvelopeStateChange,
  onSubmitRsvp,
}) => {
  const isBn = lang === 'bn';
  const font = PREMIUM_FONT_PAIRINGS.find((f) => f.id === data.fontPairingId) || PREMIUM_FONT_PAIRINGS[0];
  const animKey: DigitalAnimationStyle = data.animationStyle || 'royal-fade';
  const animCfg = ANIM_VARIANTS[animKey] || ANIM_VARIANTS['royal-fade'];

  const envelopeShouldShow = forceEnvelope !== undefined ? forceEnvelope : Boolean(data.envelopeEnabled && !previewMode);
  const [envelopePhase, setEnvelopePhase] = useState<'sealed' | 'opening' | 'opened'>(
    envelopeShouldShow ? 'sealed' : 'opened'
  );

  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'maybe' | 'declined'>('attending');
  const [guestCount, setGuestCount] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    loadStudioFonts();
  }, []);

  useEffect(() => {
    if (forceEnvelope === true) {
      setEnvelopePhase('sealed');
    } else if (forceEnvelope === false) {
      setEnvelopePhase('opened');
    }
  }, [forceEnvelope]);

  useEffect(() => {
    const update = () => {
      const target = data.eventDateIso ? new Date(data.eventDateIso).getTime() : 0;
      const diff = Math.max(0, target - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [data.eventDateIso]);

  const handleOpenEnvelope = () => {
    if (envelopePhase !== 'sealed') return;
    setEnvelopePhase('opening');
    window.setTimeout(() => {
      setEnvelopePhase('opened');
      onEnvelopeStateChange?.(true);
    }, 980);
  };

  const handleReplayEnvelope = () => {
    setEnvelopePhase('sealed');
    onEnvelopeStateChange?.(false);
  };

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    setSubmitting(true);
    try {
      if (onSubmitRsvp && invitationId) {
        await onSubmitRsvp({
          invitationId,
          invitationTitle: invitationTitle || data.title,
          shareSlug,
          guestName: guestName.trim(),
          phone: guestPhone.trim() || undefined,
          status: rsvpStatus,
          guestCount: rsvpStatus === 'declined' ? 0 : guestCount,
          message: message.trim() || undefined,
        });
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleDownloadIcs = () => {
    try {
      const start = data.eventDateIso ? new Date(data.eventDateIso) : new Date(Date.now() + 7 * 86400000);
      const validStart = Number.isNaN(start.getTime()) ? new Date(Date.now() + 7 * 86400000) : start;
      const end = new Date(validStart.getTime() + 3 * 60 * 60 * 1000);
      const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const esc = (s: string) => s.replace(/[,;\\]/g, '\\$&').replace(/\r?\n/g, '\\n');
      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Family Room//Invitation Studio//EN',
        'BEGIN:VEVENT',
        `UID:${invitationId || Date.now()}@familyroom`,
        `DTSTAMP:${fmt(new Date())}`,
        `DTSTART:${fmt(validStart)}`,
        `DTEND:${fmt(end)}`,
        `SUMMARY:${esc(data.title || 'Family Event')}`,
        `LOCATION:${esc([data.venueName, data.venueAddress].filter(Boolean).join(', '))}`,
        `DESCRIPTION:${esc(data.subtitle || data.story || '')}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ];
      const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${shareSlug || 'invitation-event'}.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore unsupported download environments safely
    }
  };

  const handleWhatsAppShare = () => {
    if (!shareUrl) return;
    const text = `${data.title}\n${data.eventDateLabel ? `📅 ${data.eventDateLabel}\n` : ''}${data.venueName ? `📍 ${data.venueName}\n` : ''}\n${shareUrl}`;
    const targetUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    const a = document.createElement('a');
    a.href = targetUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const envBg = data.envelopeColor || '#E8DCC8';
  const envFlap = data.envelopeFlapColor || '#DDD0B8';
  const envAccent = data.envelopeAccent || data.accentColor || '#B8893A';
  const envSeal = data.envelopeSealColor || '#9E2A47';
  const envText = data.envelopeTextColor || '#3B2F22';
  const envSealText = data.envelopeSealText || '♥';

  return (
    <div
      className={`w-full ${fullScreen ? 'min-h-screen' : 'min-h-full'} relative overflow-x-hidden`}
      style={{
        backgroundColor: data.themeBg,
        color: data.textColor,
        fontFamily: font.bodyFont,
      }}
    >
      {/* Ambient Floating Petals / Sparkles Layer (GPU transform-only, zero lag) */}
      {(animKey === 'petal-float' || animKey === 'sparkle-rise') && envelopePhase === 'opened' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
          {FLOATING_PETALS.map((p, idx) => (
            <motion.span
              key={idx}
              initial={{ y: animKey === 'sparkle-rise' ? '105vh' : '-8vh', opacity: 0 }}
              animate={{
                y: animKey === 'sparkle-rise' ? '-10vh' : '105vh',
                opacity: [0, 0.55, 0.45, 0],
                x: [0, idx % 2 === 0 ? 18 : -18, 0],
              }}
              transition={{
                duration: p.dur,
                delay: p.delay,
                repeat: Infinity,
                ease: 'linear',
              }}
              style={{
                position: 'absolute',
                left: p.left,
                width: p.size,
                height: animKey === 'sparkle-rise' ? p.size : p.size * 0.72,
                borderRadius: animKey === 'sparkle-rise' ? '2px' : '999px 0 999px 0',
                backgroundColor: data.accentColor,
                transform: 'rotate(45deg)',
              }}
            />
          ))}
        </div>
      )}

      {/* Tactile Interactive Envelope Overlay */}
      <AnimatePresence>
        {envelopePhase !== 'opened' && (
          <motion.div
            key="envelope-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className={`${fullScreen ? 'fixed inset-0 z-50' : 'relative min-h-[540px]'} flex flex-col items-center justify-center px-5 py-12 select-none`}
            style={{
              background: `radial-gradient(circle at 50% 35%, ${data.accentColor}28 0%, ${data.themeBg} 70%)`,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-7"
            >
              <p className="text-[11px] font-semibold tracking-[0.26em] uppercase mb-2" style={{ color: data.accentColor }}>
                {data.eyebrow}
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold"
                style={{ fontFamily: font.headingFont, color: data.textColor }}
              >
                {data.title}
              </h2>
            </motion.div>

            {/* 3D Envelope Stage */}
            <button
              type="button"
              onClick={handleOpenEnvelope}
              className="relative w-full max-w-[360px] h-[238px] cursor-pointer focus:outline-none group"
              style={{ perspective: '1000px' }}
              aria-label={isBn ? 'খাম খুলুন' : 'Open Envelope'}
            >
              {/* Envelope Back Body */}
              <div
                className="absolute inset-0 rounded-xl shadow-[0_26px_65px_rgba(0,0,0,0.42)] border"
                style={{ backgroundColor: envBg, borderColor: `${envAccent}66` }}
              />

              {/* Inner Letter Card sliding up on open */}
              <motion.div
                animate={
                  envelopePhase === 'opening'
                    ? { y: -92, opacity: 1, scale: 1 }
                    : { y: 8, opacity: 0.96, scale: 0.96 }
                }
                transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-4 top-3 bottom-4 rounded-lg shadow-md border flex flex-col items-center justify-center px-4 text-center z-10"
                style={{
                  backgroundColor: '#FFFDF9',
                  borderColor: `${envAccent}77`,
                  color: '#1F2937',
                }}
              >
                <p className="text-[9.5px] font-semibold tracking-[0.2em] uppercase" style={{ color: envAccent }}>
                  {isBn ? 'সাদর আমন্ত্রণ' : 'You Are Invited'}
                </p>
                <p
                  className="text-base sm:text-lg font-bold mt-1 leading-snug"
                  style={{ fontFamily: font.headingFont }}
                >
                  {data.title}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">{data.eventDateLabel}</p>
              </motion.div>

              {/* Left & Right Envelope Side Pocket Folds */}
              <svg
                viewBox="0 0 360 238"
                className="absolute inset-0 w-full h-full pointer-events-none z-20 rounded-xl overflow-hidden"
                preserveAspectRatio="none"
              >
                <polygon points="0,0 180,128 0,238" fill={envBg} stroke={envAccent} strokeOpacity="0.3" strokeWidth="1" />
                <polygon points="360,0 180,128 360,238" fill={envBg} stroke={envAccent} strokeOpacity="0.3" strokeWidth="1" />
                <polygon points="0,238 180,118 360,238" fill={envFlap} stroke={envAccent} strokeOpacity="0.45" strokeWidth="1.2" />
              </svg>

              {/* Top Hinged Flap (rotates open on click) */}
              <motion.div
                animate={
                  envelopePhase === 'opening'
                    ? { rotateX: 175 }
                    : { rotateX: 0 }
                }
                transition={{ duration: 0.62, ease: [0.34, 1.16, 0.64, 1] }}
                className="absolute top-0 inset-x-0 h-[136px] origin-top pointer-events-none"
                style={{
                  transformStyle: 'preserve-3d',
                  zIndex: envelopePhase === 'opening' ? 5 : 30,
                }}
              >
                <svg viewBox="0 0 360 136" className="w-full h-full drop-shadow-md" preserveAspectRatio="none">
                  <polygon
                    points="0,0 360,0 180,132"
                    fill={envFlap}
                    stroke={envAccent}
                    strokeOpacity="0.72"
                    strokeWidth="1.5"
                  />
                </svg>
              </motion.div>

              {/* Wax Seal Tap Target */}
              <motion.div
                animate={
                  envelopePhase === 'opening'
                    ? { scale: 0, opacity: 0 }
                    : { scale: [1, 1.06, 1], opacity: 1 }
                }
                transition={
                  envelopePhase === 'opening'
                    ? { duration: 0.28 }
                    : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                }
                className="absolute left-1/2 top-[116px] -translate-x-1/2 -translate-y-1/2 z-40 w-16 h-16 rounded-full flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.4)] border-2"
                style={{
                  background: `radial-gradient(circle at 35% 30%, ${envSeal}, #4A0D1D 130%)`,
                  borderColor: envAccent,
                  color: '#FFF9EF',
                }}
              >
                <span className="text-xl font-bold">{envSealText}</span>
              </motion.div>
            </button>

            <motion.p
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mt-8 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold px-4 py-2 rounded-full border"
              style={{
                borderColor: `${envAccent}66`,
                color: envText === '#3B2F22' && data.themeBg.startsWith('#0') ? data.textColor : data.textColor,
                backgroundColor: `${data.accentColor}1A`,
              }}
            >
              <MailOpen className="w-4 h-4" style={{ color: data.accentColor }} />
              <span>{data.envelopeMessage || (isBn ? 'খামটি খুলতে সিলের উপর ট্যাপ করুন' : 'Tap the seal to open')}</span>
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Invitation Website Content */}
      {envelopePhase === 'opened' && (
        <motion.div
          initial={animCfg.initial}
          animate={animCfg.animate}
          transition={{ duration: animCfg.duration, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10"
        >
          {/* Replay Envelope floating pill on full-screen public link */}
          {data.envelopeEnabled && !previewMode && (
            <button
              type="button"
              onClick={handleReplayEnvelope}
              className="fixed top-4 right-4 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border shadow-sm cursor-pointer"
              style={{
                backgroundColor: `${data.themeBg}E6`,
                borderColor: `${data.accentColor}66`,
                color: data.textColor,
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" style={{ color: data.accentColor }} />
              <span>{isBn ? 'খাম আবার দেখুন' : 'Replay Envelope'}</span>
            </button>
          )}

          {/* Hero Section */}
          <section className="relative px-6 py-16 sm:py-24 text-center overflow-hidden">
            {data.coverImageUrl && (
              <div className="absolute inset-0">
                <img
                  src={data.coverImageUrl}
                  alt={data.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-28"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to bottom, ${data.themeBg}88, ${data.themeBg})`,
                  }}
                />
              </div>
            )}

            <div className="relative z-10 max-w-2xl mx-auto">
              {data.layoutStyle === 'crescent-islamic' && (
                <svg viewBox="0 0 80 80" className="w-12 h-12 mx-auto mb-4" aria-hidden="true">
                  <path d="M46 14 A26 26 0 1 0 64 56 A20 20 0 1 1 46 14 Z" fill={data.accentColor} opacity="0.92" />
                </svg>
              )}
              {data.layoutStyle === 'alpona-bengali' && (
                <svg viewBox="0 0 80 80" className="w-12 h-12 mx-auto mb-4" aria-hidden="true">
                  <circle cx="40" cy="40" r="28" fill="none" stroke={data.accentColor} strokeWidth="1.5" />
                  <circle cx="40" cy="40" r="18" fill="none" stroke={data.accentColor} strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx="40" cy="40" r="6" fill={data.accentColor} />
                </svg>
              )}
              {data.layoutStyle === 'arch-floral' && (
                <svg viewBox="0 0 80 56" className="w-14 h-10 mx-auto mb-4" aria-hidden="true">
                  <path d="M40 44 C26 32, 18 22, 18 14 C18 7, 24 4, 30 4 C34 4, 38 7, 40 12 C42 7, 46 4, 50 4 C56 4, 62 7, 62 14 C62 22, 54 32, 40 44 Z" fill={data.accentColor} opacity="0.9" />
                </svg>
              )}

              {data.openingGreeting && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  className="text-sm sm:text-base font-medium mb-3 opacity-85"
                  style={{ color: data.accentColor, fontFamily: "'Amiri', 'Noto Serif Bengali', serif" }}
                >
                  {data.openingGreeting}
                </motion.p>
              )}

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}
                className="text-xs font-semibold tracking-[0.22em] uppercase mb-3"
                style={{ color: data.accentColor }}
              >
                {data.eyebrow}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.6 }}
                className={`${previewMode ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'} font-bold leading-tight mb-4`}
                style={{ fontFamily: font.headingFont, textWrap: 'balance' } as React.CSSProperties}
              >
                {data.title}
              </motion.h1>
              <div className="w-16 h-px mx-auto mb-4 opacity-75" style={{ backgroundColor: data.accentColor }} />
              <p className="text-sm sm:text-base max-w-lg mx-auto leading-relaxed mb-7" style={{ color: data.mutedColor }}>
                {data.subtitle}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" style={{ color: data.accentColor }} />
                  {data.eventDateLabel}
                </span>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" style={{ color: data.accentColor }} />
                  {data.venueName}
                </span>
              </div>
            </div>
          </section>

          {/* Countdown */}
          {data.showCountdown !== false && (
            <section className="px-6 pb-12">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                className="max-w-lg mx-auto grid grid-cols-4 gap-3 rounded-2xl p-4 sm:p-6 text-center border"
                style={{
                  backgroundColor: data.themeSurface,
                  borderColor: `${data.accentColor}38`,
                }}
              >
                {[
                  { val: countdown.days, label: isBn ? 'দিন' : 'Days' },
                  { val: countdown.hours, label: isBn ? 'ঘণ্টা' : 'Hours' },
                  { val: countdown.mins, label: isBn ? 'মিনিট' : 'Mins' },
                  { val: countdown.secs, label: isBn ? 'সেকেন্ড' : 'Secs' },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="text-2xl sm:text-4xl font-bold font-mono tabular-nums" style={{ color: data.accentColor }}>
                      {String(item.val).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] mt-1" style={{ color: data.mutedColor }}>
                      {item.label}
                    </div>
                  </div>
                ))}
              </motion.div>
            </section>
          )}

          {/* Story / Message */}
          {data.story && (
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="px-6 pb-14 max-w-xl mx-auto text-center"
            >
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: data.mutedColor }}>
                {data.story}
              </p>
              {data.hostLine && (
                <p className="text-xs sm:text-sm font-semibold mt-4" style={{ color: data.accentColor }}>
                  {data.hostLine}
                </p>
              )}
            </motion.section>
          )}

          {/* Event Schedule Timeline */}
          {data.schedule.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              className="px-6 pb-14 max-w-xl mx-auto"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-center mb-6" style={{ fontFamily: font.headingFont }}>
                {isBn ? 'অনুষ্ঠানের সময়সূচি' : 'Event Schedule'}
              </h2>
              <div
                className="divide-y rounded-2xl border overflow-hidden"
                style={{ borderColor: `${data.accentColor}30`, backgroundColor: data.themeSurface }}
              >
                {data.schedule.map((item) => (
                  <div key={item.id} className="p-4 flex items-start gap-4">
                    <div className="shrink-0 w-24 text-xs font-semibold tabular-nums flex items-center gap-1.5" style={{ color: data.accentColor }}>
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.time}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.title}</p>
                      {item.note && (
                        <p className="text-xs mt-0.5" style={{ color: data.mutedColor }}>
                          {item.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Venue & Map */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="px-6 pb-14 max-w-xl mx-auto"
          >
            <div
              className="rounded-2xl border p-6 sm:p-8 text-center space-y-3"
              style={{ borderColor: `${data.accentColor}30`, backgroundColor: data.themeSurface }}
            >
              <MapPin className="w-5 h-5 mx-auto" style={{ color: data.accentColor }} />
              <h3 className="text-lg sm:text-xl font-bold" style={{ fontFamily: font.headingFont }}>
                {data.venueName}
              </h3>
              <p className="text-xs sm:text-sm" style={{ color: data.mutedColor }}>
                {data.venueAddress}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {data.mapUrl && (
                  <a
                    href={data.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border transition-opacity hover:opacity-85"
                    style={{ borderColor: data.accentColor, color: data.accentColor }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isBn ? 'গুগল ম্যাপে দেখুন' : 'Open Map'}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border transition-opacity hover:opacity-85 cursor-pointer"
                  style={{ borderColor: `${data.accentColor}55`, color: data.textColor }}
                >
                  <CalendarPlus className="w-3.5 h-3.5" style={{ color: data.accentColor }} />
                  <span>{isBn ? 'ক্যালেন্ডারে সেভ করুন' : 'Add to Calendar'}</span>
                </button>
                {data.contactPhone && (
                  <a
                    href={`tel:${data.contactPhone}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium opacity-90 hover:opacity-100"
                    style={{ color: data.textColor }}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{data.contactPhone}</span>
                  </a>
                )}
              </div>
            </div>
          </motion.section>

          {/* Dress Code & Wishes / Gift Note */}
          {(data.dressCode || data.giftNote) && (
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="px-6 pb-14 max-w-xl mx-auto"
            >
              <div className={`grid grid-cols-1 ${data.dressCode && data.giftNote ? 'sm:grid-cols-2' : ''} gap-3.5`}>
                {data.dressCode && (
                  <div
                    className="rounded-2xl border p-5 text-center space-y-1.5"
                    style={{ borderColor: `${data.accentColor}30`, backgroundColor: data.themeSurface }}
                  >
                    <Shirt className="w-4 h-4 mx-auto" style={{ color: data.accentColor }} />
                    <p className="text-[11px] font-semibold opacity-75" style={{ color: data.accentColor }}>
                      {isBn ? 'পোশাক বিধি' : 'Dress Code'}
                    </p>
                    <p className="text-xs sm:text-sm leading-relaxed">{data.dressCode}</p>
                  </div>
                )}
                {data.giftNote && (
                  <div
                    className="rounded-2xl border p-5 text-center space-y-1.5"
                    style={{ borderColor: `${data.accentColor}30`, backgroundColor: data.themeSurface }}
                  >
                    <HeartHandshake className="w-4 h-4 mx-auto" style={{ color: data.accentColor }} />
                    <p className="text-[11px] font-semibold opacity-75" style={{ color: data.accentColor }}>
                      {isBn ? 'দোয়া ও উপহার নোট' : 'Blessings & Gift Note'}
                    </p>
                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: data.mutedColor }}>
                      {data.giftNote}
                    </p>
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* RSVP Section */}
          {data.rsvpEnabled && (
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              className="px-6 pb-16 max-w-xl mx-auto"
            >
              <div
                className="rounded-2xl border p-6 sm:p-8"
                style={{ borderColor: `${data.accentColor}38`, backgroundColor: data.themeSurface }}
              >
                <h2 className="text-xl sm:text-2xl font-bold text-center mb-1" style={{ fontFamily: font.headingFont }}>
                  {isBn ? 'উপস্থিতি নিশ্চিত করুন (RSVP)' : 'Confirm Attendance (RSVP)'}
                </h2>
                <p className="text-xs text-center mb-5" style={{ color: data.mutedColor }}>
                  {isBn ? 'আপনার নাম ও উপস্থিতির তথ্য জানান' : 'Let the host know if you can join'}
                </p>

                {submitted ? (
                  <div className="py-6 text-center space-y-2">
                    <Check className="w-9 h-9 mx-auto" style={{ color: data.accentColor }} />
                    <p className="text-sm font-semibold">
                      {isBn ? 'ধন্যবাদ! আপনার RSVP সফলভাবে জমা হয়েছে।' : 'Thank you! Your RSVP has been recorded.'}
                    </p>
                    {previewMode && (
                      <button
                        type="button"
                        onClick={() => setSubmitted(false)}
                        className="text-xs underline opacity-75 cursor-pointer"
                      >
                        {isBn ? 'আবার দেখুন' : 'Reset preview'}
                      </button>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleRsvp} className="space-y-3 text-left">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: data.mutedColor }}>
                          {isBn ? 'আপনার নাম *' : 'Your Name *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder={isBn ? 'পূর্ণ নাম লিখুন' : 'Enter full name'}
                          className="w-full px-3 py-2 rounded-lg text-xs border bg-white text-slate-900 border-slate-300 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: data.mutedColor }}>
                          {isBn ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Phone (Optional)'}
                        </label>
                        <input
                          type="tel"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder={isBn ? '017XXXXXXXX' : '+880 17...'}
                          className="w-full px-3 py-2 rounded-lg text-xs border bg-white text-slate-900 border-slate-300 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: data.mutedColor }}>
                          {isBn ? 'উপস্থিতি' : 'Response'}
                        </label>
                        <select
                          value={rsvpStatus}
                          onChange={(e) => setRsvpStatus(e.target.value as 'attending' | 'maybe' | 'declined')}
                          className="w-full px-3 py-2 rounded-lg text-xs border bg-white text-slate-900 border-slate-300"
                        >
                          <option value="attending">{isBn ? 'আসছি' : 'Attending'}</option>
                          <option value="maybe">{isBn ? 'সম্ভবত' : 'Maybe'}</option>
                          <option value="declined">{isBn ? 'পারব না' : 'Unable to attend'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: data.mutedColor }}>
                          {isBn ? 'অতিথি সংখ্যা' : 'Guests'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={guestCount}
                          disabled={rsvpStatus === 'declined'}
                          onChange={(e) => setGuestCount(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg text-xs border bg-white text-slate-900 border-slate-300 disabled:opacity-50"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium block mb-1" style={{ color: data.mutedColor }}>
                        {isBn ? 'শুভেচ্ছা বার্তা (ঐচ্ছিক)' : 'Wishes (Optional)'}
                      </label>
                      <textarea
                        rows={2}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={isBn ? 'দোয়া ও শুভেচ্ছা লিখুন...' : 'Write your wishes...'}
                        className="w-full px-3 py-2 rounded-lg text-xs border bg-white text-slate-900 border-slate-300"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
                      style={{
                        backgroundColor: data.accentColor,
                        color: getContrastTextColor(data.accentColor, '#FFFFFF', '#0F172A'),
                      }}
                    >
                      {submitting
                        ? isBn ? 'জমা হচ্ছে...' : 'Submitting...'
                        : isBn ? 'RSVP জমা দিন' : 'Submit RSVP'}
                    </button>
                  </form>
                )}
              </div>
            </motion.section>
          )}

          {/* Footer Share Bar */}
          {shareUrl && !previewMode && (
            <footer className="px-6 pb-14 text-center space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                  style={{ borderColor: `${data.accentColor}55`, color: data.textColor }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'লিংক কপি করুন' : 'Copy Link')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                  style={{ borderColor: `${data.accentColor}55`, color: data.textColor }}
                >
                  <MessageCircle className="w-3.5 h-3.5" style={{ color: data.accentColor }} />
                  <span>{isBn ? 'হোয়াটসঅ্যাপে পাঠান' : 'Share WhatsApp'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQr((q) => !q)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                  style={{ borderColor: `${data.accentColor}55`, color: data.textColor }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{isBn ? 'QR কোড' : 'QR Code'}</span>
                </button>
              </div>
              {showQr && (
                <div className="inline-block p-4 bg-white rounded-xl shadow-md">
                  <QRCodeSVG value={shareUrl} size={136} />
                </div>
              )}
              <p className="text-[11px] opacity-55 pt-2">
                {isBn ? 'আমন্ত্রণ স্টুডিও • ফ্যামিলি রুম' : 'Created with Invitation Studio'}
              </p>
            </footer>
          )}
        </motion.div>
      )}
    </div>
  );
};
