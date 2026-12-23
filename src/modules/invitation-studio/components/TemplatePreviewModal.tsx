import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Check,
  Smartphone,
  Monitor,
  MailOpen,
  FileImage,
  Languages,
} from 'lucide-react';
import { INVITATION_CATEGORIES, PREMIUM_FONT_PAIRINGS } from '../constants/categories';
import { RichInvitationTemplate } from '../constants/templates';
import { buildDigitalDataFromTemplate } from '../services/invitationStore';
import { StudioLanguage } from '../types';
import { TemplatePreviewArt } from './TemplatePreviewArt';
import { DigitalInvitationRenderer } from './DigitalInvitationRenderer';
import { getContrastTextColor } from '../utils/colorContrast';

interface TemplatePreviewModalProps {
  template: RichInvitationTemplate | null;
  templates: RichInvitationTemplate[];
  lang: StudioLanguage;
  favoriteIds: string[];
  onClose: () => void;
  onSelectTemplate: (template: RichInvitationTemplate) => void;
  onToggleFavorite: (templateId: string) => void;
  onEditTemplate: (template: RichInvitationTemplate) => void;
}

type PreviewStageMode = 'card' | 'envelope' | 'web';

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  templates,
  lang,
  favoriteIds,
  onClose,
  onSelectTemplate,
  onToggleFavorite,
  onEditTemplate,
}) => {
  const [previewLang, setPreviewLang] = useState<StudioLanguage>(lang);
  const [stageMode, setStageMode] = useState<PreviewStageMode>('card');
  const [webDevice, setWebDevice] = useState<'mobile' | 'desktop'>('mobile');

  useEffect(() => {
    setPreviewLang(lang);
  }, [lang, template?.id]);

  useEffect(() => {
    if (!template) return;
    setStageMode(template.kind === 'digital' ? 'web' : 'card');
  }, [template?.id, template?.kind]);

  const currentIndex = useMemo(() => {
    if (!template) return -1;
    return templates.findIndex((t) => t.id === template.id);
  }, [template, templates]);

  const handlePrev = () => {
    if (templates.length === 0 || currentIndex < 0) return;
    const prevIdx = (currentIndex - 1 + templates.length) % templates.length;
    onSelectTemplate(templates[prevIdx]);
  };

  const handleNext = () => {
    if (templates.length === 0 || currentIndex < 0) return;
    const nextIdx = (currentIndex + 1) % templates.length;
    onSelectTemplate(templates[nextIdx]);
  };

  useEffect(() => {
    if (!template) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const digitalData = useMemo(() => {
    if (!template) return null;
    return buildDigitalDataFromTemplate(template, previewLang);
  }, [template, previewLang]);

  const isBn = previewLang === 'bn';

  if (!template) return null;

  const category = INVITATION_CATEGORIES.find((c) => c.id === template.categoryId);
  const font = PREMIUM_FONT_PAIRINGS.find((f) => f.id === template.fontPairingId);
  const isFav = favoriteIds.includes(template.id);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[10020] bg-slate-950/78 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          key={template.id}
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-5xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 max-h-[92vh] studio-scroll"
        >
          {/* Interactive Live Preview Stage */}
          <div className="lg:col-span-7 bg-[#EEF1F4] flex flex-col min-h-[380px] sm:min-h-[480px] relative">
            {/* Stage Toolbar */}
            <div className="px-4 py-3 border-b border-slate-200/80 bg-white/95 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setStageMode('card')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    stageMode === 'card' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>{isBn ? 'কার্ড' : 'Card'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode('envelope')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    stageMode === 'envelope' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  <span>{isBn ? 'খাম ও সিল' : 'Envelope'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode('web')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    stageMode === 'web' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{isBn ? 'লাইভ ওয়েব' : 'Live Web'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {stageMode === 'web' && (
                  <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setWebDevice('mobile')}
                      aria-label="Mobile view"
                      className={`p-1.5 rounded-md cursor-pointer ${
                        webDevice === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWebDevice('desktop')}
                      aria-label="Desktop view"
                      className={`p-1.5 rounded-md cursor-pointer ${
                        webDevice === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewLang((l) => (l === 'bn' ? 'en' : 'bn'))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>{previewLang === 'bn' ? 'English' : 'বাংলা'}</span>
                </button>
              </div>
            </div>

            {/* Preview Viewport */}
            <div className="flex-1 p-5 sm:p-8 flex items-center justify-center overflow-auto relative">
              {templates.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous template"
                    className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:bg-white hover:text-slate-900 shadow-md flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next template"
                    className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:bg-white hover:text-slate-900 shadow-md flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {stageMode === 'card' && (
                <div className="w-[260px] sm:w-[310px] aspect-[5/7] rounded-lg overflow-hidden shadow-[0_24px_60px_rgba(15,23,42,0.22)] ring-1 ring-black/5">
                  <TemplatePreviewArt template={template} lang={previewLang} />
                </div>
              )}

              {stageMode === 'envelope' && (
                <div className="relative w-[290px] sm:w-[340px] h-[340px] sm:h-[380px] flex items-end justify-center pt-10">
                  {/* Envelope inner back flap */}
                  <div
                    className="absolute inset-x-0 bottom-0 h-[230px] sm:h-[260px] rounded-xl shadow-2xl overflow-hidden"
                    style={{ backgroundColor: template.accentColor }}
                  >
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage: 'repeating-linear-gradient(45deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 10px)',
                      }}
                    />
                  </div>
                  {/* Card peeking inside envelope */}
                  <div className="relative z-10 w-[225px] sm:w-[260px] aspect-[5/7] -translate-y-14 sm:-translate-y-16 rounded-md overflow-hidden shadow-[0_18px_36px_rgba(0,0,0,0.24)] ring-1 ring-black/5 transition-transform duration-300 hover:-translate-y-20">
                    <TemplatePreviewArt template={template} lang={previewLang} compact />
                  </div>
                  {/* Front envelope pocket triangles */}
                  <svg
                    viewBox="0 0 340 165"
                    className="absolute inset-x-0 bottom-0 z-20 w-full h-[145px] sm:h-[165px] pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <polygon points="0,0 170,96 0,165" fill="#F8F5F0" />
                    <polygon points="340,0 170,96 340,165" fill="#EFEBE3" />
                    <polygon points="0,165 170,84 340,165" fill="#F3EFE7" />
                    <line x1="0" y1="165" x2="170" y2="84" stroke="#E2DBD0" strokeWidth="1" />
                    <line x1="340" y1="165" x2="170" y2="84" stroke="#E2DBD0" strokeWidth="1" />
                  </svg>
                  {/* Wax Seal Medallion */}
                  <div
                    className="absolute bottom-[56px] sm:bottom-[64px] left-1/2 -translate-x-1/2 z-30 w-12 h-12 rounded-full flex items-center justify-center shadow-lg border-2 border-white/40 font-serif font-bold text-sm"
                    style={{
                      backgroundColor: template.accentColor,
                      color: getContrastTextColor(template.accentColor, '#FFFFFF', '#1E293B'),
                    }}
                  >
                    {isBn ? 'শুভ' : '✦'}
                  </div>
                </div>
              )}

              {stageMode === 'web' && digitalData && (
                <div
                  className={`rounded-xl border border-slate-300 bg-white shadow-xl overflow-y-auto studio-scroll transition-all duration-200 ${
                    webDevice === 'desktop'
                      ? 'w-full h-[410px]'
                      : 'w-[300px] sm:w-[325px] h-[440px]'
                  }`}
                >
                  <DigitalInvitationRenderer
                    data={digitalData}
                    lang={previewLang}
                    previewMode
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Info & Actions Column */}
          <div className="lg:col-span-5 bg-white p-6 flex flex-col justify-between lg:overflow-y-auto studio-scroll">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-medium text-slate-500">
                  {category ? (isBn ? category.nameBn : category.nameEn) : template.categoryId}
                  {currentIndex >= 0 && (
                    <span className="ml-2 text-slate-400 tabular-nums">
                      · {currentIndex + 1}/{templates.length}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3
                className="text-2xl font-bold text-slate-900 mb-2"
                style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
              >
                {isBn ? template.titleBn : template.titleEn}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                {isBn ? template.descriptionBn : template.descriptionEn}
              </p>

              {/* Color Palette Swatches */}
              <div className="mb-5">
                <p className="text-[11px] font-medium text-slate-500 mb-2">
                  {isBn ? 'রঙের প্যালেট' : 'Color palette'}
                </p>
                <div className="flex items-center gap-2">
                  {[template.previewBg, template.accentColor, template.textColor, template.mutedColor].map((c, idx) => (
                    <div key={`${c}-${idx}`} className="flex items-center gap-1.5">
                      <span
                        className="w-6 h-6 rounded-full border border-slate-200 shadow-2xs"
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <dl className="divide-y divide-slate-100 border-y border-slate-100 text-xs">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500">{isBn ? 'ধরন' : 'Type'}</dt>
                  <dd className="font-medium text-slate-900">
                    {template.kind === 'digital'
                      ? isBn ? 'ডিজিটাল ওয়েবসাইট' : 'Digital Website'
                      : isBn ? 'প্রিন্টেবল কার্ড' : 'Printable Card'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500">{isBn ? 'মাপ' : 'Size'}</dt>
                  <dd className="font-medium text-slate-900 tabular-nums">{template.sizeLabel}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500">{isBn ? 'ফন্ট পেয়ারিং' : 'Fonts'}</dt>
                  <dd className="font-medium text-slate-900">
                    {font ? (isBn ? font.nameBn : font.nameEn) : 'Editorial'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500">{isBn ? 'অ্যাক্সেস' : 'Access'}</dt>
                  <dd className="font-semibold text-[#0F766E]">
                    {template.tier === 'premium' ? 'Pro' : isBn ? 'ফ্রি' : 'Free'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 space-y-2">
              <button
                type="button"
                onClick={() => {
                  const chosen = template;
                  onClose();
                  onEditTemplate(chosen);
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs sm:text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
              >
                <span>
                  {template.kind === 'digital'
                    ? isBn ? 'ডিজিটাল বিল্ডারে এডিট করুন' : 'Edit in Digital Builder'
                    : isBn ? 'কার্ড ডিজাইনারে এডিট করুন' : 'Edit in Card Designer'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(template.id)}
                className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
              >
                {isFav ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{isBn ? 'পছন্দসই তালিকায় সংরক্ষিত' : 'Saved in Favorites'}</span>
                  </>
                ) : (
                  <>
                    <Heart className="w-3.5 h-3.5" />
                    <span>{isBn ? 'পছন্দসই তালিকায় রাখুন' : 'Save to Favorites'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
