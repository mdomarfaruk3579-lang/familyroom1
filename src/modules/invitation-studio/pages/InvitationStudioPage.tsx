import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Palette,
  Globe,
  ArrowRight,
  User,
  ShieldCheck,
  Trash2,
  Check,
  Eye,
} from 'lucide-react';
import { useAuth } from '../../../AuthContext';
import { StudioLayout } from '../components/StudioLayout';
import { TemplatePreviewArt } from '../components/TemplatePreviewArt';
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

const TemplateLibraryView = lazy(() =>
  import('../components/TemplateLibraryView').then((m) => ({ default: m.TemplateLibraryView }))
);
const CardDesignerView = lazy(() =>
  import('../components/CardDesignerView').then((m) => ({ default: m.CardDesignerView }))
);
const DigitalBuilderView = lazy(() =>
  import('../components/DigitalBuilderView').then((m) => ({ default: m.DigitalBuilderView }))
);
const ProjectsManagerView = lazy(() =>
  import('../components/ProjectsManagerView').then((m) => ({ default: m.ProjectsManagerView }))
);
const TemplatePreviewModal = lazy(() =>
  import('../components/TemplatePreviewModal').then((m) => ({ default: m.TemplatePreviewModal }))
);
const StudioAdminDashboard = lazy(() =>
  import('../components/StudioAdminDashboard').then((m) => ({ default: m.StudioAdminDashboard }))
);

function StudioViewFallback() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-12 flex items-center justify-center min-h-[260px]">
      <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#0F766E] animate-spin" />
    </div>
  );
}

export default function InvitationStudioPage() {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [prefs, setPrefs] = useState<StudioPreferences>(() => loadStudioPreferences());
  const [lang, setLang] = useState<StudioLanguage>(prefs.defaultLang);
  const [activeTab, setActiveTab] = useState<StudioTab>('overview');
  const [libraryCategory, setLibraryCategory] = useState<string>('all');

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
    }, 2400);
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
    () => [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [projects]
  );

  // Curated showcase of distinct layouts right on the Overview page
  const showcaseTemplates = useMemo(() => {
    const seen = new Set<string>();
    const picked: RichInvitationTemplate[] = [];
    for (const tpl of STARTER_TEMPLATES) {
      if (!seen.has(tpl.layout)) {
        seen.add(tpl.layout);
        picked.push(tpl);
      }
      if (picked.length >= 12) break;
    }
    return picked;
  }, []);

  const handleToggleFavorite = (templateId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(templateId)
        ? prev.filter((id) => id !== templateId)
        : [...prev, templateId];
      saveFavoriteTemplateIds(user?.uid, next);
      return next;
    });
  };

  const handleSaveProject = (project: InvitationProject) => {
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
      syncDigitalInvitationToCloud(stamped).then((ok) => {
        if (ok) {
          notify(isBn ? 'ক্লাউডে প্রকাশিত হয়েছে! লিংকটি সবার জন্য চালু।' : 'Synced live for all guests!');
        }
      });
    }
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

  return (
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
          <div className="space-y-8">
            {/* Editorial Overview Heading */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <h2
                  className="text-2xl sm:text-4xl font-bold text-slate-900 leading-tight"
                  style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif", textWrap: 'balance' }}
                >
                  {isBn
                    ? 'আপনার প্রতিটি আয়োজনের জন্য নিখুঁত আমন্ত্রণ'
                    : 'Design Print Cards & Digital Invitations'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-xl">
                  {isBn
                    ? 'বাংলা ও ইংরেজি প্রিমিয়াম ফন্টে কার্ড তৈরি, খাম ও লাইভ ওয়েব প্রিভিউ এবং PNG/JPG/PDF ডাউনলোড।'
                    : 'Create bilingual invitation cards with envelope & live website previews, then export HD PNG/JPG/PDF.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenNewDigital}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>{isBn ? 'ডিজিটাল ইনভাইট তৈরি' : 'New Digital Invite'}</span>
              </button>
            </div>

            {/* 4-Column Tabular Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { labelBn: 'সংরক্ষিত কার্ড', labelEn: 'Saved Cards', val: stats.totalDesigns, target: 'my-designs' as StudioTab },
                { labelBn: 'ডিজিটাল ইনভাইট', labelEn: 'Digital Invites', val: stats.totalInvitations, target: 'my-invitations' as StudioTab },
                { labelBn: 'প্রকাশিত লিংক', labelEn: 'Published', val: stats.publishedCount, target: 'published' as StudioTab },
                { labelBn: 'সংগৃহীত RSVP', labelEn: 'RSVPs Collected', val: stats.rsvpCount, target: 'published' as StudioTab },
              ].map((m) => (
                <button
                  key={m.labelEn}
                  type="button"
                  onClick={() => setActiveTab(m.target)}
                  className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 p-5 text-left transition-colors cursor-pointer"
                >
                  <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
                    {m.val}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {isBn ? m.labelBn : m.labelEn}
                  </div>
                </button>
              ))}
            </div>

            {/* Curated Unique Design Showcase with Instant Live Preview */}
            <section>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {isBn ? 'ইউনিক ডিজাইন প্রিভিউ গ্যালারি' : 'Unique Design Preview Gallery'}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isBn
                      ? 'যেকোনো কার্ডে ক্লিক করে কার্ড, খাম ও সিল এবং লাইভ ওয়েব প্রিভিউ দেখুন'
                      : 'Click any card to preview Card, Envelope & Wax Seal, and Live Website modes'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLibraryCategory('all');
                    setActiveTab('templates');
                  }}
                  className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isBn ? `সব দেখুন (${STARTER_TEMPLATES.length}) →` : `Browse all (${STARTER_TEMPLATES.length}) →`}
                </button>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {showcaseTemplates.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="group bg-white rounded-xl border border-slate-200 hover:border-slate-300 overflow-hidden text-left transition-colors flex flex-col"
                    style={{ contentVisibility: 'auto', containIntrinsicSize: '240px 350px' }}
                  >
                    <div
                      onClick={() => setOverviewPreview(tpl)}
                      className="relative aspect-[4/5] w-full overflow-hidden border-b border-slate-100 cursor-pointer"
                    >
                      <TemplatePreviewArt template={tpl} lang={lang} compact />
                      <div className="absolute inset-0 bg-slate-900/56 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col items-center justify-center gap-2 p-3">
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
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {isBn ? tpl.titleBn : tpl.titleEn}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {tpl.kind === 'digital' ? (isBn ? 'ডিজিটাল ওয়েব' : 'Digital Web') : tpl.sizeLabel}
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
            </section>

            {/* Primary Dual Product Workspace Launchers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl bg-slate-900 text-white p-6 flex flex-col justify-between gap-6">
                <div>
                  <Palette className="w-5 h-5 text-teal-400 mb-4" />
                  <h3
                    className="text-xl sm:text-2xl font-bold mb-1.5"
                    style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                  >
                    {isBn ? 'কার্ড ডিজাইনার ও প্রিন্ট এক্সপোর্ট' : 'Card Designer & Print Export'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {isBn
                      ? 'ড্র্যাগ অ্যান্ড ড্রপ লেয়ার, বাংলা ও ইংরেজি ফন্ট, আলপনা/আর্চ ফ্রেম, ছবি আপলোড এবং HD PNG, JPG ও PDF ডাউনলোড।'
                      : 'Drag-and-drop layers, bilingual typography, ornamental frames, photo uploads, and HD PNG, JPG, and PDF export.'}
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

              <div className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-6">
                <div>
                  <Globe className="w-5 h-5 text-[#0F766E] mb-4" />
                  <h3
                    className="text-xl sm:text-2xl font-bold text-slate-900 mb-1.5"
                    style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
                  >
                    {isBn ? 'ডিজিটাল ইনভাইটেশন ওয়েব বিল্ডার' : 'Digital Invitation Builder'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isBn
                      ? 'কাউন্টডাউন, সময়সূচি, ম্যাপ লিংক, QR কোড এবং রিয়েল RSVP ফর্মসহ আলাদা /invite/slug ওয়েবসাইট প্রকাশ করুন।'
                      : 'Publish interactive invitation sites with countdowns, schedules, maps, QR sharing, and working RSVP forms.'}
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
            </div>

            {/* 24 Category Quick Directory */}
            <section>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  {isBn ? 'অনুষ্ঠানের ক্যাটাগরি (২৪)' : 'Browse by Event Category (24)'}
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {INVITATION_CATEGORIES.map((cat) => (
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
            </section>
          </div>
        )}

        <Suspense fallback={<StudioViewFallback />}>
          {activeTab === 'card-designer' && activeCardProject && (
            <CardDesignerView
              lang={lang}
              project={activeCardProject}
              onSave={handleSaveProject}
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
        </Suspense>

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
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {/* Quiet Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10030] bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg inline-flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
