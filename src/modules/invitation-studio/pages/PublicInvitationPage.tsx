import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MailOpen, RotateCcw } from 'lucide-react';
import {
  fetchPublishedInvitationBySlug,
  incrementInvitationView,
  submitPublicRsvp,
} from '../services/invitationStore';
import { loadStudioFonts } from '../constants/studioAssets';
import { InvitationProject } from '../types';
import { DigitalInvitationRenderer } from '../components/DigitalInvitationRenderer';
import { StudioErrorBoundary } from '../components/StudioErrorBoundary';

export default function PublicInvitationPage() {
  const { slug } = useParams<{ slug: string }>();
  const [invitation, setInvitation] = useState<InvitationProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/invite/${slug || ''}` : '';

  useEffect(() => {
    loadStudioFonts();
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    fetchPublishedInvitationBySlug(slug)
      .then((found) => {
        if (cancelled) return;
        setInvitation(found);
        if (found?.id) {
          incrementInvitationView(found.id);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('নেটওয়ার্ক বা সার্ভারে সাময়িক সমস্যা হয়েছে।');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, attempt]);

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0B2320] text-[#F5E0BE] gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-[#E8C99B]/25 border-t-[#E8C99B] animate-spin" />
        <p className="text-xs font-medium tracking-wide opacity-80">আমন্ত্রণপত্র খোলা হচ্ছে...</p>
      </div>
    );
  }

  if (errorMsg || !invitation || !invitation.digitalData) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center px-4 py-12 bg-[#F6F7F8]"
        style={{ fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif" }}
      >
        <div className="max-w-lg w-full rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0F766E] flex items-center justify-center mx-auto mb-5">
            <MailOpen className="w-6 h-6" />
          </div>
          <h1
            className="text-2xl font-bold text-slate-900 mb-2"
            style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
          >
            {errorMsg ? 'সংযোগে সমস্যা হয়েছে' : 'আমন্ত্রণপত্রটি পাওয়া যায়নি'}
          </h1>
          <p className="text-xs text-slate-500 mb-2 font-mono break-all">/invite/{slug}</p>
          <p className="text-sm text-slate-600 leading-relaxed mb-7">
            {errorMsg || 'এই লিংকের আমন্ত্রণটি এখনো প্রকাশিত হয়নি অথবা মুছে ফেলা হয়েছে। আমন্ত্রণ স্টুডিও থেকে নতুন করে পাবলিশ করুন।'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              className="inline-flex items-center gap-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-4 py-2.5 rounded-lg cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>আবার চেষ্টা করুন</span>
            </button>
            <Link
              to="/invitations"
              className="inline-flex items-center gap-1.5 bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors"
            >
              আমন্ত্রণ স্টুডিওতে যান
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-4 py-2.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>হোমে ফিরুন</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <StudioErrorBoundary fallbackTitle="আমন্ত্রণপত্র প্রদর্শনে সমস্যা হয়েছে">
      <div className="w-full min-h-screen">
        <DigitalInvitationRenderer
          data={invitation.digitalData}
          lang="bn"
          invitationId={invitation.id}
          invitationTitle={invitation.title}
          shareSlug={invitation.shareSlug}
          shareUrl={shareUrl}
          fullScreen
          onSubmitRsvp={(rsvp) => submitPublicRsvp(rsvp)}
        />
      </div>
    </StudioErrorBoundary>
  );
}
