import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MailOpen } from 'lucide-react';
import { addRsvp, findPublishedInvitationBySlug } from '../services/invitationStore';
import { DigitalInvitationRenderer } from '../components/DigitalInvitationRenderer';

export default function PublicInvitationPage() {
  const { slug } = useParams<{ slug: string }>();

  const invitation = useMemo(() => findPublishedInvitationBySlug(slug), [slug]);
  const shareUrl = `${window.location.origin}/invite/${slug || ''}`;

  if (!invitation || !invitation.digitalData) {
    return (
      <div
        className="min-h-[65vh] flex items-center justify-center px-4 py-12"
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
            আমন্ত্রণপত্রটি পাওয়া যায়নি
          </h1>
          <p className="text-xs text-slate-500 mb-2 font-mono">/invite/{slug}</p>
          <p className="text-sm text-slate-600 leading-relaxed mb-7">
            এই লিংকের আমন্ত্রণটি এখনো প্রকাশিত হয়নি অথবা মুছে ফেলা হয়েছে। আমন্ত্রণ স্টুডিও থেকে নতুন করে পাবলিশ করুন।
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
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
    <div className="max-w-3xl mx-auto rounded-2xl overflow-hidden border border-slate-200 shadow-lg my-4">
      <DigitalInvitationRenderer
        data={invitation.digitalData}
        lang="bn"
        invitationId={invitation.id}
        shareUrl={shareUrl}
        onSubmitRsvp={(rsvp) => addRsvp(rsvp)}
      />
    </div>
  );
}
