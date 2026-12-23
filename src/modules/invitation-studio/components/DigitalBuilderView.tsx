import React, { useState } from 'react';
import {
  ArrowLeft,
  Save,
  Send,
  Copy,
  Check,
  ExternalLink,
  Smartphone,
  Monitor,
  Plus,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import { PREMIUM_FONT_PAIRINGS } from '../constants/categories';
import { slugifyEventTitle } from '../services/invitationStore';
import {
  DigitalInvitationData,
  DigitalScheduleItem,
  InvitationProject,
  StudioLanguage,
} from '../types';
import { DigitalInvitationRenderer } from './DigitalInvitationRenderer';

interface DigitalBuilderViewProps {
  lang: StudioLanguage;
  project: InvitationProject;
  onSave: (project: InvitationProject) => void;
  onBack: () => void;
  onNotify: (message: string) => void;
}

type BuilderSection = 'event' | 'theme' | 'schedule' | 'venue';

const THEME_PRESETS = [
  { label: 'Emerald Royal', bg: '#0B3A3D', surface: 'rgba(255,255,255,0.06)', accent: '#E8C99B', text: '#FAF3E7', muted: '#C4D7D3' },
  { label: 'Ivory Classic', bg: '#FBF8F3', surface: '#FFFFFF', accent: '#9E3A47', text: '#24181A', muted: '#6E5A5D' },
  { label: 'Crimson Alpona', bg: '#6E1820', surface: 'rgba(255,255,255,0.07)', accent: '#F2C97D', text: '#FFF6E8', muted: '#E6CBB3' },
  { label: 'Midnight Slate', bg: '#0F172A', surface: 'rgba(255,255,255,0.06)', accent: '#38BDF8', text: '#F8FAFC', muted: '#CBD5E1' },
  { label: 'Sage Botanical', bg: '#F3F7F4', surface: '#FFFFFF', accent: '#0F766E', text: '#142621', muted: '#526A62' },
];

export const DigitalBuilderView: React.FC<DigitalBuilderViewProps> = ({
  lang,
  project,
  onSave,
  onBack,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [title, setTitle] = useState(project.title);
  const [shareSlug, setShareSlug] = useState(project.shareSlug || slugifyEventTitle(project.title));
  const [status, setStatus] = useState(project.status);
  const [data, setData] = useState<DigitalInvitationData>(project.digitalData!);
  const [section, setSection] = useState<BuilderSection>('event');
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    setTitle(project.title);
    setShareSlug(project.shareSlug || slugifyEventTitle(project.title));
    setStatus(project.status);
    if (project.digitalData) setData(project.digitalData);
  }, [project.id]);

  const liveUrl = `${window.location.origin}/invite/${shareSlug}`;

  const update = (patch: Partial<DigitalInvitationData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const handleSave = (nextStatus?: 'draft' | 'published') => {
    const cleanSlug = slugifyEventTitle(shareSlug || title || 'event');
    const finalStatus = nextStatus || status;
    setShareSlug(cleanSlug);
    setStatus(finalStatus);
    onSave({
      ...project,
      title: title.trim() || data.title || 'Untitled Invitation',
      shareSlug: cleanSlug,
      status: finalStatus,
      eventDate: data.eventDateIso,
      digitalData: data,
      updatedAt: new Date().toISOString(),
    });
    onNotify(
      finalStatus === 'published'
        ? isBn ? `আমন্ত্রণটি /invite/${cleanSlug} লিংকে প্রকাশিত হয়েছে!` : `Published live at /invite/${cleanSlug}!`
        : isBn ? 'ড্রাফট সংরক্ষিত হয়েছে।' : 'Draft saved.'
    );
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopied(true);
      onNotify(isBn ? 'লিংক কপি করা হয়েছে।' : 'Shareable link copied.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onNotify(isBn ? 'ছবির আকার ৪ MB-এর কম হতে হবে।' : 'Image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update({ coverImageUrl: String(reader.result || '') });
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addScheduleRow = () => {
    const next: DigitalScheduleItem = {
      id: `sch-${Date.now().toString(36)}`,
      time: isBn ? 'রাত ৮:৩০' : '8:30 PM',
      title: isBn ? 'নতুন পর্ব' : 'New Segment',
      note: '',
    };
    update({ schedule: [...data.schedule, next] });
  };

  const updateScheduleRow = (id: string, patch: Partial<DigitalScheduleItem>) => {
    update({
      schedule: data.schedule.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    });
  };

  const removeScheduleRow = (id: string) => {
    update({ schedule: data.schedule.filter((row) => row.id !== id) });
  };

  return (
    <div className="flex flex-col min-h-[78vh] bg-[#F1F3F5]">
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isBn ? 'ফিরে যান' : 'Back'}</span>
          </button>
          <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-36 sm:w-52 px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-[#0F766E] focus:outline-none text-xs sm:text-sm font-semibold text-slate-900 bg-transparent truncate"
          />
          <span className="hidden md:inline text-[11px] font-medium text-slate-500">
            {status === 'published' ? (isBn ? 'প্রকাশিত' : 'Published') : (isBn ? 'ড্রাফট' : 'Draft')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {status === 'published' && (
            <>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isBn ? 'লিংক কপি' : 'Copy Link'}</span>
              </button>
              <a
                href={`/invite/${shareSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isBn ? 'লাইভ দেখুন' : 'Open Live'}</span>
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isBn ? 'ড্রাফট সেভ' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave('published')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{status === 'published' ? (isBn ? 'আপডেট করুন' : 'Update Live') : (isBn ? 'পাবলিশ করুন' : 'Publish')}</span>
          </button>
        </div>
      </div>

      {/* Split Builder Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Form Panel */}
        <div className="lg:col-span-5 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
          <div className="grid grid-cols-4 border-b border-slate-200">
            {([
              { id: 'event', bn: 'বিবরণ', en: 'Details' },
              { id: 'theme', bn: 'থিম', en: 'Theme' },
              { id: 'schedule', bn: 'সময়সূচি', en: 'Schedule' },
              { id: 'venue', bn: 'স্থান ও RSVP', en: 'Venue & RSVP' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  section === tab.id
                    ? 'border-[#0F766E] text-[#0F766E] bg-slate-50 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {isBn ? tab.bn : tab.en}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4 lg:overflow-y-auto lg:max-h-[76vh] studio-scroll text-xs">
            {section === 'event' && (
              <>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'শেয়ারযোগ্য লিংক কোড' : 'Shareable URL Slug'}</label>
                  <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                    <span className="px-2.5 py-2 text-slate-500 border-r border-slate-200 font-mono text-[11px]">/invite/</span>
                    <input
                      type="text"
                      value={shareSlug}
                      onChange={(e) => setShareSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      className="flex-1 px-2.5 py-2 bg-white text-slate-900 font-mono text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'ছোট শিরোনাম (Eyebrow)' : 'Eyebrow Line'}</label>
                  <input
                    type="text"
                    value={data.eyebrow}
                    onChange={(e) => update({ eyebrow: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'অনুষ্ঠানের শিরোনাম / নাম' : 'Event Title / Names'}</label>
                  <input
                    type="text"
                    value={data.title}
                    onChange={(e) => update({ title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'উপ-শিরোনাম' : 'Subtitle'}</label>
                  <textarea
                    rows={2}
                    value={data.subtitle}
                    onChange={(e) => update({ subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-medium text-slate-700 block mb-1">{isBn ? 'কাউন্টডাউন তারিখ ও সময়' : 'Countdown Date & Time'}</label>
                    <input
                      type="datetime-local"
                      value={data.eventDateIso}
                      onChange={(e) => update({ eventDateIso: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-slate-700 block mb-1">{isBn ? 'দেখানোর তারিখ লেখা' : 'Display Date Label'}</label>
                    <input
                      type="text"
                      value={data.eventDateLabel}
                      onChange={(e) => update({ eventDateLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'গল্প / আমন্ত্রণ বার্তা' : 'Story / Message'}</label>
                  <textarea
                    rows={3}
                    value={data.story}
                    onChange={(e) => update({ story: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'আয়োজক' : 'Hosted By'}</label>
                  <input
                    type="text"
                    value={data.hostLine}
                    onChange={(e) => update({ hostLine: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>
              </>
            )}

            {section === 'theme' && (
              <>
                <div>
                  <label className="font-medium text-slate-700 block mb-2">{isBn ? 'কালার প্যালেট' : 'Color Palette'}</label>
                  <div className="grid grid-cols-1 gap-2">
                    {THEME_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => update({
                          themeBg: p.bg,
                          themeSurface: p.surface,
                          accentColor: p.accent,
                          textColor: p.text,
                          mutedColor: p.muted,
                        })}
                        className={`p-2.5 rounded-lg border flex items-center justify-between cursor-pointer ${
                          data.themeBg === p.bg ? 'border-[#0F766E] bg-slate-50' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-medium text-slate-800">{p.label}</span>
                        <span className="flex items-center gap-1">
                          <span className="w-5 h-5 rounded border border-slate-200" style={{ backgroundColor: p.bg }} />
                          <span className="w-5 h-5 rounded border border-slate-200" style={{ backgroundColor: p.accent }} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'ফন্ট পেয়ারিং' : 'Font Pairing'}</label>
                  <select
                    value={data.fontPairingId}
                    onChange={(e) => update({ fontPairingId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {PREMIUM_FONT_PAIRINGS.map((fp) => (
                      <option key={fp.id} value={fp.id}>{isBn ? fp.nameBn : fp.nameEn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'মোটিফ স্টাইল' : 'Motif Style'}</label>
                  <select
                    value={data.layoutStyle}
                    onChange={(e) => update({ layoutStyle: e.target.value as DigitalInvitationData['layoutStyle'] })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="arch-floral">Arch Floral</option>
                    <option value="alpona-bengali">Bengali Alpona</option>
                    <option value="crescent-islamic">Islamic Crescent</option>
                    <option value="editorial">Editorial Minimal</option>
                    <option value="festive">Festive</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'কভার ছবি (ঐচ্ছিক)' : 'Cover Image (Optional)'}</label>
                  <label className="w-full px-3 py-2.5 rounded-lg border border-dashed border-slate-300 hover:border-[#0F766E] flex items-center justify-center gap-2 cursor-pointer text-slate-700 font-medium">
                    <ImageIcon className="w-4 h-4 text-[#0F766E]" />
                    <span>{data.coverImageUrl ? (isBn ? 'ছবি পরিবর্তন করুন' : 'Change Cover Photo') : (isBn ? 'ছবি আপলোড করুন' : 'Upload Cover Photo')}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
                  </label>
                  {data.coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => update({ coverImageUrl: undefined })}
                      className="mt-1.5 text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      {isBn ? 'ছবি মুছে ফেলুন' : 'Remove cover photo'}
                    </button>
                  )}
                </div>
              </>
            )}

            {section === 'schedule' && (
              <div className="space-y-3">
                {data.schedule.map((row) => (
                  <div key={row.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.time}
                        onChange={(e) => updateScheduleRow(row.id, { time: e.target.value })}
                        placeholder={isBn ? 'সময়' : 'Time'}
                        className="w-28 px-2.5 py-1.5 rounded bg-white border border-slate-200 text-xs"
                      />
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => updateScheduleRow(row.id, { title: e.target.value })}
                        placeholder={isBn ? 'পর্বের নাম' : 'Title'}
                        className="flex-1 px-2.5 py-1.5 rounded bg-white border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeScheduleRow(row.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={row.note || ''}
                      onChange={(e) => updateScheduleRow(row.id, { note: e.target.value })}
                      placeholder={isBn ? 'সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)' : 'Short note (optional)'}
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addScheduleRow}
                  className="w-full py-2 rounded-lg border border-dashed border-slate-300 hover:border-[#0F766E] text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'নতুন সময়সূচি যোগ করুন' : 'Add Schedule Item'}</span>
                </button>
              </div>
            )}

            {section === 'venue' && (
              <>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'ভেন্যুর নাম' : 'Venue Name'}</label>
                  <input
                    type="text"
                    value={data.venueName}
                    onChange={(e) => update({ venueName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'সম্পূর্ণ ঠিকানা' : 'Full Address'}</label>
                  <textarea
                    rows={2}
                    value={data.venueAddress}
                    onChange={(e) => update({ venueAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'গুগল ম্যাপ লিংক' : 'Google Maps URL'}</label>
                  <input
                    type="url"
                    value={data.mapUrl}
                    onChange={(e) => update({ mapUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">{isBn ? 'যোগাযোগ নম্বর' : 'Contact Phone'}</label>
                  <input
                    type="text"
                    value={data.contactPhone}
                    onChange={(e) => update({ contactPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <label className="flex items-center justify-between pt-2 border-t border-slate-100 cursor-pointer">
                  <span className="font-medium text-slate-800">{isBn ? 'অতিথিদের RSVP ফর্ম চালু রাখুন' : 'Enable Guest RSVP Form'}</span>
                  <input
                    type="checkbox"
                    checked={data.rsvpEnabled}
                    onChange={(e) => update({ rsvpEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#0F766E]"
                  />
                </label>
              </>
            )}
          </div>
        </div>

        {/* Right Live Preview Pane */}
        <div className="lg:col-span-7 p-4 sm:p-6 bg-[#ECEFF2] flex flex-col items-center">
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 mb-4">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                device === 'mobile' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                device === 'desktop' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> Desktop
            </button>
          </div>

          <div
            className={`rounded-2xl shadow-[0_18px_50px_rgba(15,23,42,0.16)] border border-white transition-all duration-200 bg-white lg:overflow-y-auto lg:max-h-[74vh] studio-scroll overflow-x-hidden ${
              device === 'mobile' ? 'w-full max-w-[390px]' : 'w-full'
            }`}
          >
            <DigitalInvitationRenderer
              data={data}
              lang={lang}
              previewMode
              shareUrl={liveUrl}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
