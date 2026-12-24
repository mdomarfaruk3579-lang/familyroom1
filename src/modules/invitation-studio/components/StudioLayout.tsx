import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutDashboard,
  Palette,
  Globe,
  FolderHeart,
  Mail,
  LayoutGrid,
  Heart,
  FileEdit,
  Send,
  Clock,
  Settings,
  Languages,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { StudioLanguage, StudioTab } from '../types';

interface StudioLayoutProps {
  lang: StudioLanguage;
  onToggleLang: () => void;
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onQuickCreateCard: () => void;
  counts?: {
    designs: number;
    invitations: number;
    drafts: number;
    published: number;
    favorites: number;
  };
  userEmail?: string | null;
  isAdmin?: boolean;
  children: React.ReactNode;
}

interface NavItem {
  id: StudioTab;
  labelBn: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'workspace' | 'library' | 'system';
  countKey?: 'designs' | 'invitations' | 'drafts' | 'published' | 'favorites';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', labelBn: 'ড্যাশবোর্ড', labelEn: 'Overview', icon: LayoutDashboard, group: 'workspace' },
  { id: 'card-designer', labelBn: 'কার্ড ডিজাইনার', labelEn: 'Card Designer', icon: Palette, group: 'workspace' },
  { id: 'digital-builder', labelBn: 'ডিজিটাল বিল্ডার', labelEn: 'Digital Builder', icon: Globe, group: 'workspace' },
  { id: 'templates', labelBn: 'টেমপ্লেট', labelEn: 'Templates', icon: LayoutGrid, group: 'library' },
  { id: 'my-designs', labelBn: 'আমার কার্ড', labelEn: 'My Designs', icon: FolderHeart, group: 'library', countKey: 'designs' },
  { id: 'my-invitations', labelBn: 'ডিজিটাল আমন্ত্রণ', labelEn: 'My Invitations', icon: Mail, group: 'library', countKey: 'invitations' },
  { id: 'favorites', labelBn: 'পছন্দসই', labelEn: 'Favorites', icon: Heart, group: 'library', countKey: 'favorites' },
  { id: 'drafts', labelBn: 'ড্রাফটস', labelEn: 'Drafts', icon: FileEdit, group: 'library', countKey: 'drafts' },
  { id: 'published', labelBn: 'প্রকাশিত ও RSVP', labelEn: 'Published & RSVP', icon: Send, group: 'library', countKey: 'published' },
  { id: 'recently-edited', labelBn: 'সাম্প্রতিক কাজ', labelEn: 'Recent', icon: Clock, group: 'library' },
  { id: 'settings', labelBn: 'সেটিংস', labelEn: 'Settings', icon: Settings, group: 'system' },
  { id: 'admin-dashboard', labelBn: 'অ্যাডমিন প্যানেল', labelEn: 'Admin Panel', icon: ShieldCheck, group: 'system' },
];

export const StudioLayout: React.FC<StudioLayoutProps> = ({
  lang,
  onToggleLang,
  activeTab,
  onSelectTab,
  onQuickCreateCard,
  counts,
  userEmail,
  isAdmin = false,
  children,
}) => {
  const isBn = lang === 'bn';
  const isEditorView = activeTab === 'card-designer' || activeTab === 'digital-builder';
  const visibleNavItems = isAdmin ? NAV_ITEMS : NAV_ITEMS.filter((n) => n.id !== 'admin-dashboard');

  const groups: { key: NavItem['group']; labelBn: string; labelEn: string }[] = [
    { key: 'workspace', labelBn: 'ওয়ার্কস্পেস', labelEn: 'Workspace' },
    { key: 'library', labelBn: 'লাইব্রেরি', labelEn: 'Library' },
    { key: 'system', labelBn: 'অ্যাকাউন্ট', labelEn: 'Account' },
  ];

  return (
    <div
      className="w-full max-w-[1440px] mx-auto bg-[#F6F7F8] text-slate-900 border border-slate-200 rounded-2xl overflow-x-clip shadow-[0_12px_40px_rgba(15,23,42,0.06)]"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif" }}
    >
      {/* Top 3-Zone Header Bar */}
      <header className="h-16 px-4 sm:px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isBn ? 'ফ্যামিলি রুম' : 'Family Room'}</span>
          </Link>
          <span className="h-4 w-px bg-slate-200 shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
          >
            {isBn ? 'আমন্ত্রণ স্টুডিও' : 'Invitation Studio'}
          </button>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-600">
          {(['overview', 'templates', 'card-designer', 'digital-builder', ...(isAdmin ? ['admin-dashboard'] : ['published'])] as StudioTab[]).map((tabId) => {
            const item = visibleNavItems.find((n) => n.id === tabId)!;
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => onSelectTab(tabId)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0F766E] text-slate-900 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {isBn ? item.labelBn : item.labelEn}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {userEmail && (
            <span className="hidden xl:inline text-xs text-slate-500 truncate max-w-[160px]">
              {userEmail}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{isBn ? 'English' : 'বাংলা'}</span>
          </button>
          <button
            type="button"
            onClick={onQuickCreateCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isBn ? 'নতুন কার্ড' : 'New Card'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Horizontal Nav */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto studio-scroll">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{isBn ? item.labelBn : item.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Main Workspace Area */}
      <div className="flex min-h-[74vh]">
        {/* Desktop Sidebar (auto-collapses on full-canvas editors for maximum space) */}
        {!isEditorView && (
          <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white border-r border-slate-200 px-3 py-5 gap-6">
            {groups.map((grp) => (
              <div key={grp.key}>
                <p className="px-3 mb-2 text-[11px] font-medium text-slate-400">
                  {isBn ? grp.labelBn : grp.labelEn}
                </p>
                <div className="flex flex-col gap-0.5">
                  {visibleNavItems.filter((i) => i.group === grp.key).map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const countVal = item.countKey && counts ? counts[item.countKey] : undefined;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTab(item.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-slate-100 text-slate-900 font-semibold'
                            : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0F766E]' : 'text-slate-400'}`} />
                          <span className="truncate">{isBn ? item.labelBn : item.labelEn}</span>
                        </span>
                        {typeof countVal === 'number' && countVal > 0 && (
                          <span className="text-[11px] text-slate-500 tabular-nums font-mono">
                            {countVal}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </aside>
        )}

        {/* Content Viewport */}
        <main className={`flex-1 min-w-0 ${isEditorView ? 'p-0' : 'p-5 sm:p-8'}`}>
          {children}
        </main>
      </div>
    </div>
  );
};
