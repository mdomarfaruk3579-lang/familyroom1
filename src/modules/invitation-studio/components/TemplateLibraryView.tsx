import React, { useMemo, useState } from 'react';
import {
  Search,
  Heart,
  Eye,
  ArrowRight,
} from 'lucide-react';
import { INVITATION_CATEGORIES } from '../constants/categories';
import { RichInvitationTemplate, STARTER_TEMPLATES } from '../constants/templates';
import { StudioLanguage } from '../types';
import { TemplatePreviewArt } from './TemplatePreviewArt';
import { TemplatePreviewModal } from './TemplatePreviewModal';

interface TemplateLibraryViewProps {
  lang: StudioLanguage;
  favoriteIds: string[];
  initialCategoryId?: string;
  onToggleFavorite: (templateId: string) => void;
  onlyFavorites?: boolean;
  onSelectForEditing: (template: RichInvitationTemplate) => void;
}

type KindFilter = 'all' | 'card' | 'digital';
type TierFilter = 'all' | 'free' | 'premium';
type SortOption = 'popular' | 'newest' | 'featured';

interface TemplateTileProps {
  template: RichInvitationTemplate;
  lang: StudioLanguage;
  categoryLabel: string;
  isFav: boolean;
  onToggleFavorite: (id: string) => void;
  onPreview: (tpl: RichInvitationTemplate) => void;
  onEdit: (tpl: RichInvitationTemplate) => void;
}

const TemplateTile = React.memo<TemplateTileProps>(({
  template: tpl,
  lang,
  categoryLabel,
  isFav,
  onToggleFavorite,
  onPreview,
  onEdit,
}) => {
  const isBn = lang === 'bn';
  return (
    <article
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '260px 390px' }}
    >
      <div
        className="relative aspect-[4/5] w-full overflow-hidden border-b border-slate-100 bg-slate-50 cursor-pointer"
        onClick={() => onPreview(tpl)}
      >
        <TemplatePreviewArt template={tpl} lang={lang} compact />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(tpl.id);
          }}
          aria-label="Favorite template"
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isFav
              ? 'bg-rose-600 text-white'
              : 'bg-white/95 text-slate-500 hover:text-rose-600 border border-slate-200/80'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : ''}`} />
        </button>

        <div className="absolute inset-0 bg-slate-900/58 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col items-center justify-center gap-2 p-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreview(tpl);
            }}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isBn ? 'লাইভ প্রিভিউ' : 'Live Preview'}</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(tpl);
            }}
            className="inline-flex items-center gap-1.5 bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>{isBn ? 'এডিট করুন' : 'Customize'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-900 truncate">
            {isBn ? tpl.titleBn : tpl.titleEn}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 truncate">
            <span>{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{tpl.kind === 'digital' ? (isBn ? 'ওয়েবসাইট' : 'Web') : tpl.sizeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className={tpl.tier === 'premium' ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
              {tpl.tier === 'premium' ? 'Pro' : isBn ? 'ফ্রি' : 'Free'}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onPreview(tpl)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {isBn ? 'প্রিভিউ' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={() => onEdit(tpl)}
            className="text-xs font-semibold text-[#0F766E] hover:text-[#0D635D] cursor-pointer"
          >
            {isBn ? 'ব্যবহার করুন →' : 'Use template →'}
          </button>
        </div>
      </div>
    </article>
  );
});

TemplateTile.displayName = 'TemplateTile';

export const TemplateLibraryView: React.FC<TemplateLibraryViewProps> = ({
  lang,
  favoriteIds,
  initialCategoryId = 'all',
  onToggleFavorite,
  onlyFavorites = false,
  onSelectForEditing,
}) => {
  const isBn = lang === 'bn';

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>(initialCategoryId);
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [previewTemplate, setPreviewTemplate] = useState<RichInvitationTemplate | null>(null);
  const [visibleCount, setVisibleCount] = useState(16);

  React.useEffect(() => {
    setCategoryId(initialCategoryId);
    setVisibleCount(16);
  }, [initialCategoryId]);

  React.useEffect(() => {
    setVisibleCount(16);
  }, [search, categoryId, kindFilter, tierFilter, sortBy, onlyFavorites]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, { nameBn: string; nameEn: string }>();
    for (const c of INVITATION_CATEGORIES) {
      map.set(c.id, { nameBn: c.nameBn, nameEn: c.nameEn });
    }
    return map;
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STARTER_TEMPLATES.filter((t) => {
      if (onlyFavorites && !favoriteIds.includes(t.id)) return false;
      if (categoryId !== 'all' && t.categoryId !== categoryId) return false;
      if (kindFilter !== 'all' && t.kind !== kindFilter) return false;
      if (tierFilter !== 'all' && t.tier !== tierFilter) return false;
      if (q) {
        const cat = categoryMap.get(t.categoryId);
        const hay = `${t.titleEn} ${t.titleBn} ${t.descriptionEn} ${t.descriptionBn} ${cat?.nameEn || ''} ${cat?.nameBn || ''} ${t.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'popular') return b.popularity - a.popularity;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return b.popularity - a.popularity;
    });
  }, [onlyFavorites, favoriteIds, categoryId, kindFilter, tierFilter, search, sortBy, categoryMap]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <h2
            className="text-2xl sm:text-3xl font-bold text-slate-900"
            style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
          >
            {onlyFavorites
              ? isBn ? 'পছন্দসই টেমপ্লেট' : 'Saved Favorites'
              : isBn ? 'টেমপ্লেট লাইব্রেরি' : 'Template Library'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {isBn
              ? `${filteredTemplates.length}টি এডিটেবল টেমপ্লেট · ২৪টি ক্যাটাগরি · কার্ড, খাম ও লাইভ ওয়েব প্রিভিউ`
              : `${filteredTemplates.length} editable templates · 24 event categories · Card, envelope & live web preview`}
          </p>
        </div>

        {(categoryId !== 'all' || kindFilter !== 'all' || tierFilter !== 'all' || search) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryId('all');
              setKindFilter('all');
              setTierFilter('all');
            }}
            className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBn ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'বিয়ে, জন্মদিন, ঈদ বা নাম দিয়ে খুঁজুন...' : 'Search wedding, birthday, Eid, template name...'}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F766E] focus:bg-white"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F766E]"
          >
            <option value="all">{isBn ? 'সব ক্যাটাগরি (২৪)' : 'All Categories (24)'}</option>
            {INVITATION_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {isBn ? cat.nameBn : cat.nameEn}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F766E]"
          >
            <option value="featured">{isBn ? 'বাছাইকৃত' : 'Featured'}</option>
            <option value="popular">{isBn ? 'জনপ্রিয়' : 'Most Popular'}</option>
            <option value="newest">{isBn ? 'নতুন' : 'Newest'}</option>
          </select>

          <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-lg shrink-0">
            {([
              { id: 'all', bn: 'সব', en: 'All' },
              { id: 'card', bn: 'কার্ড', en: 'Card' },
              { id: 'digital', bn: 'ওয়েব', en: 'Web' },
            ] as const).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKindFilter(k.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  kindFilter === k.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isBn ? k.bn : k.en}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-lg shrink-0">
            {([
              { id: 'all', bn: 'সব', en: 'All' },
              { id: 'free', bn: 'ফ্রি', en: 'Free' },
              { id: 'premium', bn: 'প্রো', en: 'Pro' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierFilter(t.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tierFilter === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isBn ? t.bn : t.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Template Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Heart className="w-7 h-7 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900 mb-1">
            {onlyFavorites
              ? isBn ? 'এখনও কোনো টেমপ্লেট পছন্দ করা হয়নি' : 'No favorite templates yet'
              : isBn ? 'মিলে যায় এমন কোনো টেমপ্লেট পাওয়া যায়নি' : 'No matching templates found'}
          </p>
          <p className="text-xs text-slate-500">
            {onlyFavorites
              ? isBn ? 'যেকোনো টেমপ্লেটের হার্ট আইকনে ক্লিক করে এখানে সংরক্ষণ করুন।' : 'Click the heart icon on any template to bookmark it.'
              : isBn ? 'অন্য কীওয়ার্ড লিখুন বা ফিল্টার রিসেট করুন।' : 'Try a different keyword or reset the filters.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredTemplates.slice(0, visibleCount).map((tpl) => {
              const cat = categoryMap.get(tpl.categoryId);
              const categoryLabel = cat ? (isBn ? cat.nameBn : cat.nameEn) : tpl.categoryId;
              return (
                <TemplateTile
                  key={tpl.id}
                  template={tpl}
                  lang={lang}
                  categoryLabel={categoryLabel}
                  isFav={favoriteIds.includes(tpl.id)}
                  onToggleFavorite={onToggleFavorite}
                  onPreview={setPreviewTemplate}
                  onEdit={onSelectForEditing}
                />
              );
            })}
          </div>
          {filteredTemplates.length > visibleCount && (
            <div className="flex flex-col items-center gap-2 pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 16)}
                className="px-6 py-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-900 shadow-xs transition-colors cursor-pointer"
              >
                {isBn
                  ? `আরও ডিজাইন দেখুন (${filteredTemplates.length - visibleCount}টি বাকি)`
                  : `Show more templates (${filteredTemplates.length - visibleCount} left)`}
              </button>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {isBn
                  ? `${Math.min(visibleCount, filteredTemplates.length)} / ${filteredTemplates.length}টি দেখানো হচ্ছে`
                  : `Showing ${Math.min(visibleCount, filteredTemplates.length)} of ${filteredTemplates.length}`}
              </span>
            </div>
          )}
        </>
      )}

      {/* Rich Interactive Preview Modal (Card / Envelope / Live Website) */}
      <TemplatePreviewModal
        template={previewTemplate}
        templates={filteredTemplates}
        lang={lang}
        favoriteIds={favoriteIds}
        onClose={() => setPreviewTemplate(null)}
        onSelectTemplate={setPreviewTemplate}
        onToggleFavorite={onToggleFavorite}
        onEditTemplate={onSelectForEditing}
      />
    </div>
  );
};
