import { useEffect, useMemo, useState } from 'react';
import {
  Palette,
  Globe,
  ArrowRight,
  User,
  ShieldCheck,
  Trash2,
  Check,
  Eye,
  MailOpen,
  CalendarPlus,
  Printer,
  Users,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../../AuthContext';
import { StudioLayout } from '../components/StudioLayout';
import { StudioErrorBoundary } from '../components/StudioErrorBoundary';
import { TemplatePreviewArt } from '../components/TemplatePreviewArt';
import { TemplateLibraryView } from '../components/TemplateLibraryView';
import { CardDesignerView } from '../components/CardDesignerView';
import { DigitalBuilderView } from '../components/DigitalBuilderView';
import { ProjectsManagerView } from '../components/ProjectsManagerView';
import { TemplatePreviewModal } from '../components/TemplatePreviewModal';
import { StudioAdminDashboard } from '../components/StudioAdminDashboard';
import { INVITATION_CATEGORIES } from '../constants/categories';
import { RichInvitationTemplate, STARTER_TEMPLATES } from '../constants/templates';
import {
  clearWorkspaceData,
  computeStudioStats,
  createCardProjectFromTemplate,
  createDefaultCardProject,
  createDefaultDigitalProject,
  createDigitalProjectFromTemplate,
  deleteAdminInvitation,
  deleteStudioProject,
  loadAllRsvps,
  loadFavoriteTemplateIds,
  loadStudioPreferences,
  loadStudioProjects,
  saveFavoriteTemplateIds,
  saveStudioPreferences,
  syncDigitalInvitationToCloud,
  upsertStudioProject,
} from '../services/invitationStore';
import {
  InvitationProject,
  StudioLanguage,
  StudioPreferences,
  StudioTab,
} from '../types';

type ShowcaseFilter = 'all' | 'wedding' | 'family' | 'digital';

const CATEGORY_GROUPS = [
  { key: 'wedding', bn: 'বিয়ে ও আনুষ্ঠানিকতা', en: 'Wedding & Events' },
  { key: 'religious', bn: 'ইসলামিক ও ধর্মীয়', en: 'Islamic & Religious' },
  { key: 'family', bn: 'পরিবার ও ঘরোয়া', en: 'Family & Home' },
  { key: 'celebration', bn: 'উৎসব ও জন্মদিন', en: 'Celebrations' },
  { key: 'professional', bn: 'পেশাদার ও কর্পোরেট', en: 'Professional' },
] as const;

export default function InvitationStudioPage() {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [prefs, setPrefs] = useState<StudioPreferences>(() => loadStudioPreferences());
  const [lang, setLang] = useState<StudioLanguage>(prefs.defaultLang);
  const [activeTab, setActiveTab] = useState<StudioTab>('overview');
  const [libraryCategory, setLibraryCategory] = useState<string>('all');
  const [showcaseFilter, setShowcaseFilter] = useState<ShowcaseFilter>('all');

  const [projects, setProjects] = useState<InvitationProject[]>(() => loadStudioProjects(user?.uid));
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteTemplateIds(user?.uid));
  const [rsvps, setRsvps] = useState(() => loadAllRsvps());
  const [activeCardProject, setActiveCardProject] = useState<InvitationProject | null>(null);
  const [activeDigitalProject, setActiveDigitalProject] = useState<InvitationProject | null>(null);
  const [overviewPreview, setOverviewPreview] = useState<RichInvitationTemplate | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const isBn = lang === 'bn';

  useEffect(() => {
    setProjects(loadStudioProjects(user?.uid));
    setFavoriteIds(loadFavoriteTemplateIds(user?.uid));
    setRsvps(loadAllRsvps());
  }, [user?.uid]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const stats = useMemo(
    () => computeStudioStats(projects, favoriteIds.length, rsvps.length),
    [projects, favoriteIds.length, rsvps.length]
  );

  const cardProjects = useMemo(() => projects.filter((p) => p.kind === 'card'), [projects]);
  const digitalProjects = useMemo(() => projects.filter((p) => p.kind === 'digital'), [projects]);
  const draftProjects = useMemo(() => projects.filter((p) => p.status === 'draft'), [projects]);
  const publishedProjects = useMemo(() => projects.filter((p) => p.status === 'published'), [projects]);
  const recentProjects = useMemo(
    () => [...projects].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')),
    [projects]
  );

  // Showcase newest 2027 templates first in hero trio
  const heroShowcase = useMemo(() => {
    const newestFirst = [...STARTER_TEMPLATES].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return newestFirst.slice(0, 3);
  }, []);

  // Curated filterable overview gallery
  const showcaseTemplates = useMemo(() => {
    const sorted = [...STARTER_TEMPLATES].sort((a, b) => {
      const dateCmp = b.createdAt.localeCompare(a.createdAt);
      if (dateCmp !== 0) return dateCmp;
      return b.popularity - a.popularity;
    });

    const filtered = sorted.filter((tpl) => {
      if (showcaseFilter === 'digital') return tpl.kind === 'digital';
      if (showcaseFilter === 'wedding') {
        return ['wedding', 'bengali-wedding', 'nikah', 'holud', 'mehendi', 'engagement', 'save-the-date'].includes(tpl.categoryId);
      }
      if (showcaseFilter === 'family') {
        return ['anniversary', 'birthday', 'kids-birthday', 'aqiqah', 'eid', 'ramadan', 'new-year', 'family-gathering', 'housewarming'].includes(tpl.categoryId);
      }
      return true;
    });

    const seen = new Set<string>();
    const picked: RichInvitationTemplate[] = [];
    for (const tpl of filtered) {
      const key = showcaseFilter === 'all' ? `${tpl.layout}-${tpl.kind}` : tpl.id;
      if (!seen.has(key)) {
        seen.add(key);
        picked.push(tpl);
      }
      if (picked.length >= 8) break;
    }
    return picked.length >= 4 ? picked : filtered.slice(0, 8);
  }, [showcaseFilter]);

  const handleToggleFavorite = (templateId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(templateId)
        ? prev.filter((id) => id !== templateId)
        : [...prev, templateId];
      saveFavoriteTemplateIds(user?.uid, next);
      return next;
    });
  };

  const handleSaveProject = async (project: InvitationProject): Promise<boolean> => {
    const stamped: InvitationProject = {
      ...project,
      ownerName: project.ownerName || user?.displayName || (isBn ? 'অতিথি ব্যবহারকারী' : 'Guest User'),
      ownerEmail: project.ownerEmail || user?.email || '',
    };
    const updated = upsertStudioProject(user?.uid, stamped);
    setProjects(updated);
    if (stamped.kind === 'card') setActiveCardProject(stamped);
    else setActiveDigitalProject(stamped);

    if (stamped.kind === 'digital' && stamped.status === 'published') {
      return await syncDigitalInvitationToCloud(stamped);
    }
    return true;
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    const updated = deleteStudioProject(user?.uid, projectId);
    setProjects(updated);
    if (target?.kind === 'digital') {
      deleteAdminInvitation(projectId, target.shareSlug).catch(() => {});
    }
    if (activeCardProject?.id === projectId) setActiveCardProject(null);
    if (activeDigitalProject?.id === projectId) setActiveDigitalProject(null);
    notify(isBn ? 'প্রজেক্ট মুছে ফেলা হয়েছে।' : 'Project deleted.');
  };

  const handleDuplicateProject = (project: InvitationProject) => {
    const now = new Date().toISOString();
    const clone: InvitationProject = {
      ...project,
      id: `${project.kind}-${Date.now().toString(36)}`,
      title: `${project.title} (Copy)`,
      status: 'draft',
      shareSlug: project.shareSlug ? `${project.shareSlug}-copy` : undefined,
      createdAt: now,
      updatedAt: now,
    };
    setProjects(upsertStudioProject(user?.uid, clone));
    notify(isBn ? 'কপি তৈরি হয়েছে।' : 'Project duplicated.');
  };

  const handleOpenNewCard = () => {
    const p = createDefaultCardProject(user?.uid, lang);
    setActiveCardProject(p);
    setActiveTab('card-designer');
  };

  const handleOpenNewDigital = () => {
    const p = createDefaultDigitalProject(user?.uid, lang);
    setActiveDigitalProject(p);
    setActiveTab('digital-builder');
  };

  const handleSelectTemplateForEditing = (tpl: RichInvitationTemplate) => {
    if (tpl.kind === 'digital') {
      setActiveDigitalProject(createDigitalProjectFromTemplate(user?.uid, tpl, lang));
      setActiveTab('digital-builder');
    } else {
      setActiveCardProject(createCardProjectFromTemplate(user?.uid, tpl, lang));
      setActiveTab('card-designer');
    }
  };

  const handleOpenProject = (project: InvitationProject) => {
    if (project.kind === 'digital') {
      setActiveDigitalProject(project);
      setActiveTab('digital-builder');
    } else {
      setActiveCardProject(project);
      setActiveTab('card-designer');
    }
  };

  const handleUpdatePrefs = (patch: Partial<StudioPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveStudioPreferences(next);
    if (patch.defaultLang) setLang(patch.defaultLang);
    notify(isBn ? 'সেটিংস আপডেট হয়েছে।' : 'Settings updated.');
  };

  const formatShortDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return '';
    }
  };

  return (
    <StudioErrorBoundary fallbackTitle={isBn ? 'আমন্ত্রণ স্টুডিও লোড করতে সমস্যা হয়েছে' : 'Unable to load Invitation Studio'}>
      <div className="py-2 sm:py-4 relative">
        <StudioLayout
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
          activeTab={activeTab}
          onSelectTab={(tab) => {
            if (tab === 'card-designer' && !activeCardProject) {
              setActiveCardProject(createDefaultCardProject(user?.uid, lang));
            }
            if (tab === 'digital-builder' && !activeDigitalProject) {
              setActiveDigitalProject(createDefaultDigitalProject(user?.uid, lang));
            }
            if (tab === 'templates') setLibraryCategory('all');
            setActiveTab(tab);
          }}
          onQuickCreateCard={handleOpenNewCard}
          counts={{
            designs: stats.totalDesigns,
            invitations: stats.totalInvitations,
            drafts: stats.draftCount,
            published: stats.publishedCount,
            favorites: stats.favoriteCount,
          }}
          userEmail={user?.email}
          isAdmin={isAdmin}
        >
          {activeTab === 'overview' && (
            <div className="space-y-10 sm:space-y-12">
              {/* 1. Split Editorial Hero */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch pb-8 border-b border-slate-200">
                <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      {isBn ? 'প্রিন্ট কার্ড · ডিজিটাল ওয়েব · ৭০টি টেমপ্লেট' : 'Print cards · Digital web · 70 curated templates'}
                    </p>
                    <h2
                      className="text-3xl sm:text-5xl font-bold text-slate-900 leading-[1.15] tracking-tight"
                      style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif", textWrap: 'balance' }}
                    >
                      {isBn
                        ? 'প্রতিটি শুভ আয়োজনের জন্য নিখুঁত আমন্ত্রণপত্র'
                        : 'Craft timeless invitations for every celebration'}
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 mt-4 max-w-xl leading-relaxed">
                      {isBn
                        ? 'বাংলা ও ইংরেজি প্রিমিয়াম ফন্টে কার্ড ডিজাইন, ওয়াক্স-সিল খাম প্রিভিউ, ক্যালেন্ডার ও ম্যাপ সংযুক্ত ওয়েবসাইট এবং রিয়েল-টাইম RSVP সংগ্রহ — এক স্টুডিওতেই সবকিছু।'
                        : 'Design print-ready cards in Bengali and English, preview interactive wax-seal envelopes, and publish shareable event pages with live RSVP tracking.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleOpenNewCard}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Palette className="w-4 h-4" />
                      <span>{isBn ? 'নতুন কার্ড তৈরি করুন' : 'Create Print Card'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenNewDigital}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-[#0F766E]" />
                      <span>{isBn ? 'ডিজিটাল ওয়েব বানান' : 'Build Digital Invite'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Layered Editorial Preview Trio */}
                <div className="lg:col-span-6 bg-[#ECEFF1] rounded-2xl border border-slate-200/80 p-5 sm:p-7 flex items-center justify-center relative overflow-hidden min-h-[280px] sm:min-h-[340px]">
                  <div className="flex items-center justify-center w-full max-w-md relative">
                    {heroShowcase[1] && (
                      <button
                        type="button"
                        onClick={() => setOverviewPreview(heroShowcase[1])}
                        aria-label="Preview design"
                        className="hidden sm:block w-[140px] aspect-[5/7] rounded-lg overflow-hidden shadow-lg ring-1 ring-black/10 -rotate-6 -mr-8 opacity-90 hover:opacity-100 hover:-translate-y-2 transition-transform cursor-pointer shrink-0"
                      >
                        <TemplatePreviewArt template={heroShowcase[1]} lang={lang} compact />
                      </button>
                    )}
                    {heroShowcase[0] && (
                      <button
                        type="button"
                        onClick={() => setOverviewPreview(heroShowcase[0])}
                        aria-label="Preview featured design"
                        className="relative z-10 w-[180px] sm:w-[195px] aspect-[5/7] rounded-xl overflow-hidden shadow-[0_22px_50px_rgba(15,23,42,0.28)] ring-1 ring-black/10 hover:-translate-y-2 transition-transform cursor-pointer shrink-0"
                      >
                        <TemplatePreviewArt template={heroShowcase[0]} lang={lang} compact />
                      </button>
                    )}
                    {heroShowcase[2] && (
                      <button
                        type="button"
                        onClick={() => setOverviewPreview(heroShowcase[2])}
                        aria-label="Preview design"
                        className="hidden sm:block w-[140px] aspect-[5/7] rounded-lg overflow-hidden shadow-lg ring-1 ring-black/10 rotate-6 -ml-8 opacity-90 hover:opacity-100 hover:-translate-y-2 transition-transform cursor-pointer shrink-0"
                      >
                        <TemplatePreviewArt template={heroShowcase[2]} lang={lang} compact />
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* 2. 4-Column Tabular Metrics Row */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { labelBn: 'মোট টেমপ্লেট', labelEn: 'Ready Templates', val: STARTER_TEMPLATES.length, target: 'templates' as StudioTab },
                  { labelBn: 'সংরক্ষিত কার্ড', labelEn: 'Saved Cards', val: stats.totalDesigns, target: 'my-designs' as StudioTab },
                  { labelBn: 'ডিজিটাল ওয়েবসাইট', labelEn: 'Digital Invites', val: stats.totalInvitations, target: 'my-invitations' as StudioTab },
                  { labelBn: 'সংগৃহীত RSVP', labelEn: 'Guest RSVPs', val: stats.rsvpCount, target: 'published' as StudioTab },
                ].map((m) => (
                  <button
                    key={m.labelEn}
                    type="button"
                    onClick={() => setActiveTab(m.target)}
                    className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 p-4 sm:p-5 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
                      {m.val}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {isBn ? m.labelBn : m.labelEn}
                    </div>
                  </button>
                ))}
              </section>

              {/* 3. Quick Resume Recent Projects (only when user has saved work) */}
              {recentProjects.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#0F766E]" />
                      <span>{isBn ? 'সাম্প্রতিক প্রজেক্ট চালিয়ে যান' : 'Continue Recent Work'}</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('recently-edited')}
                      className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isBn ? 'সব দেখুন →' : 'View all →'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {recentProjects.slice(0, 3).map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => handleOpenProject(proj)}
                        className="bg-white rounded-xl border border-slate-200 hover:border-[#0F766E] p-4 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{proj.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {proj.kind === 'digital' ? (isBn ? 'ডিজিটাল ওয়েব' : 'Digital Web') : (isBn ? 'প্রিন্ট কার্ড' : 'Print Card')}
                            <span aria-hidden="true"> · </span>
                            {proj.status === 'published' ? (isBn ? 'প্রকাশিত' : 'Published') : (isBn ? 'ড্রাফট' : 'Draft')}
                            <span aria-hidden="true"> · </span>
                            {formatShortDate(proj.updatedAt)}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. Curated Collection Showcase with Interactive Filter Tabs */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h3
                      className="text-xl sm:text-2xl font-bold text-slate-900"
                      style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                    >
                      {isBn ? 'নতুন ও জনপ্রিয় ডিজাইন কালেকশন' : 'Fresh & Trending Collection'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isBn
                        ? 'নতুন ২০২৭ সংস্করণসহ যেকোনো ডিজাইনে ট্যাপ করে কার্ড, খাম ও ওয়েব প্রিভিউ দেখুন'
                        : 'Including 2027 editions — tap any card to preview print, envelope, and live web views'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg self-start sm:self-auto overflow-x-auto max-w-full">
                    {([
                      { id: 'all', bn: 'সব', en: 'All' },
                      { id: 'wedding', bn: 'বিয়ে ও নিকাহ', en: 'Wedding' },
                      { id: 'family', bn: 'পারিবারিক ও উৎসব', en: 'Festive' },
                      { id: 'digital', bn: 'ডিজিটাল ওয়েব', en: 'Web' },
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setShowcaseFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          showcaseFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {isBn ? tab.bn : tab.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {showcaseTemplates.map((tpl) => (
                    <article
                      key={tpl.id}
                      className="group bg-white rounded-xl border border-slate-200 hover:border-slate-300 overflow-hidden text-left transition-colors flex flex-col min-w-0"
                    >
                      <div
                        onClick={() => setOverviewPreview(tpl)}
                        className="relative aspect-[4/5] w-full overflow-hidden border-b border-slate-100 cursor-pointer"
                      >
                        <TemplatePreviewArt template={tpl} lang={lang} compact />
                        <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col items-center justify-center gap-2 p-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOverviewPreview(tpl);
                            }}
                            className="inline-flex items-center gap-1.5 bg-white text-slate-900 text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isBn ? 'প্রিভিউ দেখুন' : 'Live Preview'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectTemplateForEditing(tpl);
                            }}
                            className="inline-flex items-center gap-1.5 bg-[#0F766E] text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            <span>{isBn ? 'এডিট করুন' : 'Use Design'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="p-3 flex items-center justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {isBn ? tpl.titleBn : tpl.titleEn}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {tpl.kind === 'digital' ? (isBn ? 'ডিজিটাল ওয়েব' : 'Digital Web') : tpl.sizeLabel}
                            <span aria-hidden="true"> · </span>
                            {tpl.tier === 'premium' ? 'Pro' : isBn ? 'ফ্রি' : 'Free'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOverviewPreview(tpl)}
                          aria-label="Preview template"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F766E] hover:bg-slate-100 shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLibraryCategory('all');
                      setActiveTab('templates');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-900 transition-colors cursor-pointer"
                  >
                    <span>
                      {isBn
                        ? `সম্পূর্ণ লাইব্রেরি দেখুন (${STARTER_TEMPLATES.length}টি ডিজাইন)`
                        : `Explore all ${STARTER_TEMPLATES.length} templates`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </section>

              {/* 5. 3-Step Editorial Workflow */}
              <section className="border-t border-slate-200 pt-8 sm:pt-10">
                <h3
                  className="text-xl sm:text-2xl font-bold text-slate-900 mb-6"
                  style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                >
                  {isBn ? 'তিনটি সহজ ধাপে প্রস্তুত' : 'Three simple steps to invite'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      num: '01.',
                      titleBn: 'টেমপ্লেট নির্বাচন করুন',
                      titleEn: 'Choose a template',
                      descBn: 'বিয়ে, নিকাহ, জন্মদিন, ঈদ বা ২০২৭ গালা — ২৪টি ক্যাটাগরির ৭০টি ইউনিক ডিজাইন থেকে পছন্দেরটি বেছে নিন।',
                      descEn: 'Pick from 70 artisan print and digital layouts spanning 24 event categories.',
                    },
                    {
                      num: '02.',
                      titleBn: 'তথ্য, খাম ও ফন্ট সাজান',
                      titleEn: 'Customize details & seal',
                      descBn: 'নাম, তারিখ, উদ্বোধনী বাণী, পোশাক বিধি, সময়সূচি এবং ৩ডি ওয়াক্স-সিল খামের রঙ নিজের মতো করে নিন।',
                      descEn: 'Edit bilingual typography, opening blessings, dress code, schedule, and envelope wax seal.',
                    },
                    {
                      num: '03.',
                      titleBn: 'ডাউনলোড বা লাইভ শেয়ার',
                      titleEn: 'Export or share live',
                      descBn: 'HD PNG/JPG/PDF প্রিন্ট ফাইল নামান অথবা /invite লিংক, WhatsApp ও QR কোডে পাঠিয়ে RSVP নিন।',
                      descEn: 'Download print-ready files or publish a live link with calendar save, WhatsApp, and RSVP.',
                    },
                  ].map((step) => (
                    <div key={step.num} className="space-y-2">
                      <span className="text-xs font-mono font-semibold text-[#0F766E] tabular-nums">
                        {step.num}
                      </span>
                      <h4 className="text-base font-bold text-slate-900">
                        {isBn ? step.titleBn : step.titleEn}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {isBn ? step.descBn : step.descEn}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 6. New Studio Capabilities (2x2 clean grid) */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: MailOpen,
                    titleBn: 'ইন্টারেক্টিভ ৩ডি ওয়াক্স-সিল খাম',
                    titleEn: 'Interactive Wax-Seal Envelope',
                    descBn: 'অতিথিরা লিংক খুললেই সিল ট্যাপ করে সুন্দর অ্যানিমেশনে আমন্ত্রণপত্র উন্মোচন করতে পারবেন।',
                    descEn: 'Guests tap the wax seal to reveal your invitation with smooth motion.',
                  },
                  {
                    icon: CalendarPlus,
                    titleBn: 'ক্যালেন্ডার সেভ ও গুগল ম্যাপ',
                    titleEn: 'Add to Calendar & Maps',
                    descBn: 'এক ক্লিকেই iPhone/Android ক্যালেন্ডারে (.ics) অনুষ্ঠানের সময় ও ম্যাপ লোকেশন সংরক্ষণ।',
                    descEn: 'One-tap .ics calendar downloads plus direct Google Maps directions.',
                  },
                  {
                    icon: Printer,
                    titleBn: 'প্রিন্ট-রেডি HD এক্সপোর্ট',
                    titleEn: 'Print-Ready HD Export',
                    descBn: '5×7, 4×6, A5 বা স্কয়ার মাপে 2x/3x রেজোলিউশনের PNG, JPG ও PDF ডাউনলোড সুবিধা।',
                    descEn: 'High-DPI PNG, JPG, and PDF downloads in standard portrait and square sizes.',
                  },
                  {
                    icon: Users,
                    titleBn: 'রিয়েল-টাইম RSVP ও হোয়াটসঅ্যাপ শেয়ার',
                    titleEn: 'Live RSVP & WhatsApp Share',
                    descBn: 'ক্লাউড সিঙ্ক হওয়া লিংক দিয়ে যেকোনো ডিভাইস থেকে অতিথিদের উপস্থিতি নিশ্চিত করুন।',
                    descEn: 'Cross-device cloud-synced links for effortless guest attendance tracking.',
                  },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.titleEn}
                      className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4"
                    >
                      <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0F766E] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 mb-1">
                          {isBn ? feat.titleBn : feat.titleEn}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {isBn ? feat.descBn : feat.descEn}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* 7. Dual Workspace Launchers */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-xl bg-slate-900 text-white p-6 sm:p-7 flex flex-col justify-between gap-6">
                  <div>
                    <Palette className="w-5 h-5 text-teal-400 mb-4" />
                    <h3
                      className="text-xl sm:text-2xl font-bold mb-2"
                      style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                    >
                      {isBn ? 'কার্ড ডিজাইনার ও প্রিন্ট এক্সপোর্ট' : 'Card Designer & Print Export'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {isBn
                        ? 'ড্র্যাগ অ্যান্ড ড্রপ লেয়ার, বাংলা ও ইংরেজি ৪৬টি ফন্ট স্টাইল, আলপনা/আর্চ ফ্রেম, ছবি আপলোড এবং HD PNG/JPG/PDF ডাউনলোড।'
                        : 'Drag-and-drop layers, 46 bilingual font presets, ornamental frames, photo uploads, and HD print export.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenNewCard}
                    className="inline-flex items-center gap-2 self-start bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>{isBn ? 'কার্ড ডিজাইনার খুলুন' : 'Open Card Designer'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between gap-6">
                  <div>
                    <Globe className="w-5 h-5 text-[#0F766E] mb-4" />
                    <h3
                      className="text-xl sm:text-2xl font-bold text-slate-900 mb-2"
                      style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                    >
                      {isBn ? 'ডিজিটাল ইনভাইটেশন ওয়েব বিল্ডার' : 'Digital Invitation Builder'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {isBn
                        ? 'বিসমিল্লাহ বাণী, ড্রেস কোড, উপহার নোট, কাউন্টডাউন, ম্যাপ, QR কোড, ক্যালেন্ডার সেভ ও রিয়েল RSVP ফর্মসহ /invite/slug লিংক।'
                        : 'Publish interactive invitation sites with greetings, dress code, gift note, countdown, maps, calendar save, and RSVP.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenNewDigital}
                    className="inline-flex items-center gap-2 self-start bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>{isBn ? 'ডিজিটাল বিল্ডার খুলুন' : 'Open Digital Builder'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </section>

              {/* 8. Grouped 24 Event Categories Directory */}
              <section className="space-y-4 pt-2 border-t border-slate-200">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  {isBn ? 'অনুষ্ঠান অনুযায়ী ব্রাউজ করুন (২৪টি ক্যাটাগরি)' : 'Browse by Event Category (24)'}
                </h3>
                <div className="space-y-4">
                  {CATEGORY_GROUPS.map((grp) => {
                    const cats = INVITATION_CATEGORIES.filter((c) => c.group === grp.key);
                    return (
                      <div key={grp.key} className="space-y-2">
                        <p className="text-xs font-medium text-slate-500">
                          {isBn ? grp.bn : grp.en}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                          {cats.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setLibraryCategory(cat.id);
                                setActiveTab('templates');
                              }}
                              className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-[#0F766E] text-left text-xs font-medium text-slate-700 hover:text-slate-900 truncate transition-colors cursor-pointer"
                            >
                              {isBn ? cat.nameBn : cat.nameEn}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'card-designer' && activeCardProject && (
            <CardDesignerView
              lang={lang}
              project={activeCardProject}
              onSave={(proj) => {
                void handleSaveProject(proj);
              }}
              onBack={() => setActiveTab('my-designs')}
              onNotify={notify}
              defaultExportFormat={prefs.defaultExportFormat}
              defaultExportScale={prefs.defaultExportScale}
            />
          )}

          {activeTab === 'digital-builder' && activeDigitalProject && (
            <DigitalBuilderView
              lang={lang}
              project={activeDigitalProject}
              onSave={handleSaveProject}
              onBack={() => setActiveTab('my-invitations')}
              onNotify={notify}
            />
          )}

          {activeTab === 'templates' && (
            <TemplateLibraryView
              lang={lang}
              favoriteIds={favoriteIds}
              initialCategoryId={libraryCategory}
              onToggleFavorite={handleToggleFavorite}
              onSelectForEditing={handleSelectTemplateForEditing}
            />
          )}

          {activeTab === 'favorites' && (
            <TemplateLibraryView
              lang={lang}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onlyFavorites
              onSelectForEditing={handleSelectTemplateForEditing}
            />
          )}

          {activeTab === 'my-designs' && (
            <ProjectsManagerView
              lang={lang}
              titleBn="আমার কার্ড ডিজাইন"
              titleEn="My Card Designs"
              subtitleBn="আপনার সংরক্ষিত সব প্রিন্টেবল আমন্ত্রণ কার্ড"
              subtitleEn="All your saved printable invitation cards"
              projects={cardProjects}
              onCreateNew={handleOpenNewCard}
              createLabelBn="নতুন কার্ড তৈরি"
              createLabelEn="New Card"
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onNotify={notify}
            />
          )}

          {activeTab === 'my-invitations' && (
            <ProjectsManagerView
              lang={lang}
              titleBn="ডিজিটাল আমন্ত্রণসমূহ"
              titleEn="My Digital Invitations"
              subtitleBn="আপনার তৈরি ইনভাইটেশন ওয়েবসাইট ও শেয়ারযোগ্য লিংক"
              subtitleEn="All your interactive invitation websites and links"
              projects={digitalProjects}
              rsvps={rsvps}
              onCreateNew={handleOpenNewDigital}
              createLabelBn="নতুন ডিজিটাল ইনভাইট"
              createLabelEn="New Digital Invite"
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onNotify={notify}
            />
          )}

          {activeTab === 'drafts' && (
            <ProjectsManagerView
              lang={lang}
              titleBn="ড্রাফটস"
              titleEn="Drafts"
              subtitleBn="অসম্পূর্ণ কার্ড ও অপ্রকাশিত ডিজিটাল আমন্ত্রণ"
              subtitleEn="Unfinished cards and unpublished digital invitations"
              projects={draftProjects}
              onCreateNew={handleOpenNewCard}
              createLabelBn="নতুন কাজ শুরু"
              createLabelEn="Start New"
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onNotify={notify}
            />
          )}

          {activeTab === 'published' && (
            <ProjectsManagerView
              lang={lang}
              titleBn="প্রকাশিত আমন্ত্রণ ও RSVP"
              titleEn="Published Invitations & RSVPs"
              subtitleBn="লাইভ শেয়ারযোগ্য লিংক এবং অতিথিদের উত্তর তালিকা"
              subtitleEn="Live shareable URLs and guest RSVP responses"
              projects={publishedProjects}
              rsvps={rsvps}
              showRsvpTable
              onCreateNew={handleOpenNewDigital}
              createLabelBn="নতুন ডিজিটাল ইনভাইট"
              createLabelEn="New Digital Invite"
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onNotify={notify}
            />
          )}

          {activeTab === 'recently-edited' && (
            <ProjectsManagerView
              lang={lang}
              titleBn="সাম্প্রতিক কাজ"
              titleEn="Recently Edited"
              subtitleBn="সর্বশেষ সম্পাদনা করা কার্ড ও ডিজিটাল আমন্ত্রণ"
              subtitleEn="Your most recently modified invitations"
              projects={recentProjects}
              rsvps={rsvps}
              onCreateNew={handleOpenNewCard}
              createLabelBn="নতুন কার্ড"
              createLabelEn="New Card"
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onNotify={notify}
            />
          )}

          {activeTab === 'admin-dashboard' && isAdmin && (
            <StudioAdminDashboard lang={lang} onNotify={notify} />
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-6">
              <div className="pb-4 border-b border-slate-200">
                <h2
                  className="text-2xl sm:text-3xl font-bold text-slate-900"
                  style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                >
                  {isBn ? 'স্টুডিও সেটিংস' : 'Studio Settings'}
                </h2>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {user ? user.displayName || user.email : isBn ? 'গেস্ট ভিজিটর' : 'Guest Visitor'}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {user ? user.email : isBn ? 'অ্যাকাউন্টে লগইন করা নেই' : 'Not signed in'}
                      </p>
                    </div>
                  </div>

                  {!user && (
                    <button
                      type="button"
                      onClick={() => signInWithGoogle()}
                      className="px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {isBn ? 'গুগল সাইন ইন' : 'Sign in'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <span>
                    {isBn
                      ? `বিদ্যমান ফ্যামিলি রুম অ্যাকাউন্ট ব্যবহৃত হচ্ছে ${isAdmin ? '(অ্যাডমিন)' : ''}`
                      : `Connected to your existing Family Room account ${isAdmin ? '(Admin)' : ''}`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <label className="font-medium text-slate-700 block mb-1">{isBn ? 'ডিফল্ট ভাষা' : 'Default Language'}</label>
                    <select
                      value={prefs.defaultLang}
                      onChange={(e) => handleUpdatePrefs({ defaultLang: e.target.value as StudioLanguage })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="bn">বাংলা</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-medium text-slate-700 block mb-1">{isBn ? 'এক্সপোর্ট ফরম্যাট' : 'Export Format'}</label>
                    <select
                      value={prefs.defaultExportFormat}
                      onChange={(e) => handleUpdatePrefs({ defaultExportFormat: e.target.value as StudioPreferences['defaultExportFormat'] })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="png">PNG</option>
                      <option value="jpg">JPG</option>
                      <option value="pdf">PDF</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-medium text-slate-700 block mb-1">{isBn ? 'রেজোলিউশন' : 'Export Quality'}</label>
                    <select
                      value={prefs.defaultExportScale}
                      onChange={(e) => handleUpdatePrefs({ defaultExportScale: Number(e.target.value) as 2 | 3 })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value={2}>2x Standard</option>
                      <option value={3}>3x Print HD</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      {isBn ? 'লোকাল ওয়ার্কস্পেস রিসেট' : 'Reset Local Workspace'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isBn ? 'সংরক্ষিত সব কার্ড ও ড্রাফট এই ব্রাউজার থেকে মুছে যাবে।' : 'Removes saved studio drafts and favorites from this browser.'}
                    </p>
                  </div>
                  {confirmClear ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs cursor-pointer"
                      >
                        {isBn ? 'বাতিল' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          clearWorkspaceData(user?.uid);
                          setProjects([]);
                          setFavoriteIds([]);
                          setActiveCardProject(null);
                          setActiveDigitalProject(null);
                          setConfirmClear(false);
                          notify(isBn ? 'ওয়ার্কস্পেস রিসেট হয়েছে।' : 'Workspace cleared.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        {isBn ? 'মুছে ফেলুন' : 'Confirm'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isBn ? 'রিসেট' : 'Clear Data'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </StudioLayout>

        {/* Overview Interactive Preview Modal */}
        {overviewPreview && (
          <TemplatePreviewModal
            template={overviewPreview}
            templates={showcaseTemplates}
            lang={lang}
            favoriteIds={favoriteIds}
            onClose={() => setOverviewPreview(null)}
            onSelectTemplate={setOverviewPreview}
            onToggleFavorite={handleToggleFavorite}
            onEditTemplate={handleSelectTemplateForEditing}
          />
        )}

        {/* Quiet Toast Feedback */}
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10030] bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg inline-flex items-center gap-2 max-w-[92vw]">
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        )}
      </div>
    </StudioErrorBoundary>
  );
}
