import React, { useEffect, useState } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Phone,
  Share2,
  Check,
  ExternalLink,
  Copy,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PREMIUM_FONT_PAIRINGS } from '../constants/categories';
import { DigitalInvitationData, InvitationRsvp, StudioLanguage } from '../types';
import { getContrastTextColor } from '../utils/colorContrast';

interface DigitalInvitationRendererProps {
  data: DigitalInvitationData;
  lang: StudioLanguage;
  invitationId?: string;
  shareUrl?: string;
  previewMode?: boolean;
  onSubmitRsvp?: (rsvp: Omit<InvitationRsvp, 'id' | 'submittedAt'>) => void;
}

export const DigitalInvitationRenderer: React.FC<DigitalInvitationRendererProps> = ({
  data,
  lang,
  invitationId,
  shareUrl,
  previewMode = false,
  onSubmitRsvp,
}) => {
  const isBn = lang === 'bn';
  const font = PREMIUM_FONT_PAIRINGS.find((f) => f.id === data.fontPairingId) || PREMIUM_FONT_PAIRINGS[0];

  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [guestName, setGuestName] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'maybe' | 'declined'>('attending');
  const [guestCount, setGuestCount] = useState(1);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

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

  const handleRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    if (onSubmitRsvp && invitationId) {
      onSubmitRsvp({
        invitationId,
        guestName: guestName.trim(),
        status: rsvpStatus,
        guestCount: rsvpStatus === 'declined' ? 0 : guestCount,
        message: message.trim() || undefined,
      });
    }
    setSubmitted(true);
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="w-full min-h-full relative overflow-hidden"
      style={{
        backgroundColor: data.themeBg,
        color: data.textColor,
        fontFamily: font.bodyFont,
      }}
    >
      {/* Hero Section */}
      <section className="relative px-6 py-14 sm:py-20 text-center overflow-hidden">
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
                background: `linear-gradient(to bottom, ${data.themeBg}99, ${data.themeBg})`,
              }}
            />
          </div>
        )}

        {/* Ornamental SVG crest */}
        <div className="relative z-10 max-w-2xl mx-auto">
          {data.layoutStyle === 'crescent-islamic' && (
            <svg viewBox="0 0 80 80" className="w-12 h-12 mx-auto mb-4" aria-hidden="true">
              <path
                d="M46 14 A26 26 0 1 0 64 56 A20 20 0 1 1 46 14 Z"
                fill={data.accentColor}
                opacity="0.9"
              />
            </svg>
          )}
          {data.layoutStyle === 'alpona-bengali' && (
            <svg viewBox="0 0 80 80" className="w-12 h-12 mx-auto mb-4" aria-hidden="true">
              <circle cx="40" cy="40" r="28" fill="none" stroke={data.accentColor} strokeWidth="1.5" />
              <circle cx="40" cy="40" r="18" fill="none" stroke={data.accentColor} strokeWidth="1" strokeDasharray="3 3" />
              <circle cx="40" cy="40" r="6" fill={data.accentColor} />
            </svg>
          )}

          <p
            className="text-xs font-semibold tracking-[0.18em] mb-3"
            style={{ color: data.accentColor }}
          >
            {data.eyebrow}
          </p>
          <h1
            className={`${previewMode ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'} font-bold leading-tight mb-4`}
            style={{ fontFamily: font.headingFont, textWrap: 'balance' }}
          >
            {data.title}
          </h1>
          <div className="w-14 h-px mx-auto mb-4 opacity-70" style={{ backgroundColor: data.accentColor }} />
          <p className="text-sm sm:text-base max-w-lg mx-auto leading-relaxed mb-6" style={{ color: data.mutedColor }}>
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
      <section className="px-6 pb-10">
        <div
          className="max-w-lg mx-auto grid grid-cols-4 gap-3 rounded-xl p-4 sm:p-5 text-center border"
          style={{
            backgroundColor: data.themeSurface,
            borderColor: `${data.accentColor}33`,
          }}
        >
          {[
            { val: countdown.days, label: isBn ? 'দিন' : 'Days' },
            { val: countdown.hours, label: isBn ? 'ঘণ্টা' : 'Hours' },
            { val: countdown.mins, label: isBn ? 'মিনিট' : 'Mins' },
            { val: countdown.secs, label: isBn ? 'সেকেন্ড' : 'Secs' },
          ].map((item) => (
            <div key={item.label}>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums" style={{ color: data.accentColor }}>
                {String(item.val).padStart(2, '0')}
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: data.mutedColor }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Story / Message */}
      {data.story && (
        <section className="px-6 pb-12 max-w-xl mx-auto text-center">
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: data.mutedColor }}>
            {data.story}
          </p>
          {data.hostLine && (
            <p className="text-xs sm:text-sm font-semibold mt-4" style={{ color: data.accentColor }}>
              {data.hostLine}
            </p>
          )}
        </section>
      )}

      {/* Event Schedule Timeline */}
      {data.schedule.length > 0 && (
        <section className="px-6 pb-12 max-w-xl mx-auto">
          <h2
            className="text-xl sm:text-2xl font-bold text-center mb-6"
            style={{ fontFamily: font.headingFont }}
          >
            {isBn ? 'অনুষ্ঠানের সময়সূচি' : 'Event Schedule'}
          </h2>
          <div className="divide-y rounded-xl border overflow-hidden" style={{ borderColor: `${data.accentColor}2D`, backgroundColor: data.themeSurface }}>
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
        </section>
      )}

      {/* Venue & Map */}
      <section className="px-6 pb-12 max-w-xl mx-auto">
        <div
          className="rounded-xl border p-6 text-center space-y-3"
          style={{ borderColor: `${data.accentColor}2D`, backgroundColor: data.themeSurface }}
        >
          <MapPin className="w-5 h-5 mx-auto" style={{ color: data.accentColor }} />
          <h3 className="text-lg font-bold" style={{ fontFamily: font.headingFont }}>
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
            {data.contactPhone && (
              <a
                href={`tel:${data.contactPhone}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium opacity-85 hover:opacity-100"
                style={{ color: data.textColor }}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{data.contactPhone}</span>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* RSVP Section */}
      {data.rsvpEnabled && (
        <section className="px-6 pb-14 max-w-xl mx-auto">
          <div
            className="rounded-xl border p-6"
            style={{ borderColor: `${data.accentColor}33`, backgroundColor: data.themeSurface }}
          >
            <h2
              className="text-xl sm:text-2xl font-bold text-center mb-1"
              style={{ fontFamily: font.headingFont }}
            >
              {isBn ? 'উপস্থিতি নিশ্চিত করুন (RSVP)' : 'Confirm Attendance (RSVP)'}
            </h2>
            <p className="text-xs text-center mb-5" style={{ color: data.mutedColor }}>
              {isBn ? 'আপনার নাম ও উপস্থিতির তথ্য জানান' : 'Let the host know if you can join'}
            </p>

            {submitted ? (
              <div className="py-6 text-center space-y-2">
                <Check className="w-8 h-8 mx-auto" style={{ color: data.accentColor }} />
                <p className="text-sm font-semibold">
                  {isBn ? 'ধন্যবাদ! আপনার RSVP সংরক্ষিত হয়েছে।' : 'Thank you! Your RSVP has been recorded.'}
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
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: data.mutedColor }}>
                    {isBn ? 'আপনার নাম' : 'Your Name'}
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
                      max={15}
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
                  className="w-full py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: data.accentColor,
                    color: getContrastTextColor(data.accentColor, '#FFFFFF', '#0F172A'),
                  }}
                >
                  {isBn ? 'RSVP জমা দিন' : 'Submit RSVP'}
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Footer Share Bar */}
      {shareUrl && !previewMode && (
        <footer className="px-6 pb-12 text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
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
        </footer>
      )}
    </div>
  );
};
