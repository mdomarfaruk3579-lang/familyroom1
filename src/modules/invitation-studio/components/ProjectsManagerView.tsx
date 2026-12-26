import React, { useMemo, useState } from 'react';
import {
  Search,
  Edit3,
  Copy,
  Trash2,
  ExternalLink,
  Plus,
  Users,
  Check,
  Inbox,
} from 'lucide-react';
import { INVITATION_CATEGORIES } from '../constants/categories';
import { InvitationProject, InvitationRsvp, StudioLanguage } from '../types';

interface ProjectsManagerViewProps {
  lang: StudioLanguage;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  projects: InvitationProject[];
  rsvps?: InvitationRsvp[];
  showRsvpTable?: boolean;
  onCreateNew: () => void;
  createLabelBn: string;
  createLabelEn: string;
  onOpenProject: (project: InvitationProject) => void;
  onDuplicateProject: (project: InvitationProject) => void;
  onDeleteProject: (projectId: string) => void;
  onNotify: (msg: string) => void;
}

export const ProjectsManagerView: React.FC<ProjectsManagerViewProps> = ({
  lang,
  titleBn,
  titleEn,
  subtitleBn,
  subtitleEn,
  projects,
  rsvps = [],
  showRsvpTable = false,
  onCreateNew,
  createLabelBn,
  createLabelEn,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => p.title.toLowerCase().includes(q) || (p.shareSlug || '').toLowerCase().includes(q));
  }, [projects, search]);

  const handleCopy = async (project: InvitationProject) => {
    if (!project.shareSlug) return;
    const url = `${window.location.origin}/invite/${project.shareSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(project.id);
      onNotify(isBn ? 'শেয়ারযোগ্য লিংক কপি হয়েছে।' : 'Shareable link copied.');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const getCategoryLabel = (id: string) => {
    const cat = INVITATION_CATEGORIES.find((c) => c.id === id);
    return cat ? (isBn ? cat.nameBn : cat.nameEn) : id;
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2
            className="text-2xl sm:text-3xl font-bold text-slate-900"
            style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
          >
            {isBn ? titleBn : titleEn}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {isBn ? subtitleBn : subtitleEn}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isBn ? createLabelBn : createLabelEn}</span>
        </button>
      </div>

      {/* Search */}
      {projects.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBn ? 'নাম বা লিংক দিয়ে খুঁজুন...' : 'Search by name or slug...'}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0F766E]"
          />
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Inbox className="w-7 h-7 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900 mb-1">
            {isBn ? 'এখানে এখনও কোনো আইটেম নেই' : 'No projects here yet'}
          </p>
          <p className="text-xs text-slate-500 mb-5">
            {isBn ? 'একটি টেমপ্লেট বেছে নিয়ে এখনই নতুন কাজ শুরু করুন।' : 'Start fresh or customize any template from the library.'}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? createLabelBn : createLabelEn}</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
              <tr>
                <th className="py-2.5 px-4">{isBn ? 'শিরোনাম' : 'Title'}</th>
                <th className="py-2.5 px-4">{isBn ? 'ধরন' : 'Type'}</th>
                <th className="py-2.5 px-4">{isBn ? 'অবস্থা' : 'Status'}</th>
                <th className="py-2.5 px-4">{isBn ? 'সর্বশেষ আপডেট' : 'Updated'}</th>
                <th className="py-2.5 px-4 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const countRsvp = rsvps.filter((r) => r.invitationId === p.id).length;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenProject(p)}
                        className="font-semibold text-slate-900 hover:text-[#0F766E] text-left cursor-pointer"
                      >
                        {p.title}
                      </button>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {getCategoryLabel(p.categoryId)}
                        {p.shareSlug && p.kind === 'digital' && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="font-mono">/invite/{p.shareSlug}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {p.kind === 'digital' ? (isBn ? 'ডিজিটাল ওয়েব' : 'Digital Web') : (isBn ? 'প্রিন্ট কার্ড' : 'Print Card')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`font-medium ${p.status === 'published' ? 'text-emerald-700' : 'text-slate-600'}`}>
                        {p.status === 'published' ? (isBn ? 'প্রকাশিত' : 'Published') : (isBn ? 'ড্রাফট' : 'Draft')}
                      </span>
                      {countRsvp > 0 && (
                        <span className="ml-2 text-slate-500 tabular-nums font-mono">
                          ({countRsvp} RSVP)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(p.updatedAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenProject(p)}
                          title={isBn ? 'এডিট করুন' : 'Edit'}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {p.kind === 'digital' && p.status === 'published' && p.shareSlug && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCopy(p)}
                              title={isBn ? 'লিংক কপি' : 'Copy link'}
                              className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 cursor-pointer"
                            >
                              {copiedId === p.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                            <a
                              href={`/invite/${p.shareSlug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={isBn ? 'লাইভ দেখুন' : 'Open live'}
                              className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onDuplicateProject(p)}
                          title={isBn ? 'ডুপ্লিকেট' : 'Duplicate'}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === p.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(p.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-medium cursor-pointer"
                          >
                            {isBn ? 'নিশ্চিত' : 'Confirm'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            title={isBn ? 'মুছুন' : 'Delete'}
                            className="p-1.5 rounded-md hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Collected RSVP Table */}
      {showRsvpTable && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0F766E]" />
            <h3 className="text-sm font-semibold text-slate-900">
              {isBn ? `অতিথিদের RSVP তালিকা (${rsvps.length})` : `Collected RSVPs (${rsvps.length})`}
            </h3>
          </div>
          {rsvps.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              {isBn
                ? 'কোনো অতিথি এখনও RSVP জমা দেননি। প্রকাশিত লিংক শেয়ার করলে এখানে তালিকা দেখা যাবে।'
                : 'No guest RSVPs submitted yet. Share your published /invite link to collect responses.'}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                  <tr>
                    <th className="py-2.5 px-4">{isBn ? 'অতিথির নাম' : 'Guest Name'}</th>
                    <th className="py-2.5 px-4">{isBn ? 'সিদ্ধান্ত' : 'Status'}</th>
                    <th className="py-2.5 px-4 text-right">{isBn ? 'সংখ্যা' : 'Guests'}</th>
                    <th className="py-2.5 px-4">{isBn ? 'বার্তা' : 'Message'}</th>
                    <th className="py-2.5 px-4">{isBn ? 'তারিখ' : 'Date'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rsvps.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{r.guestName}</td>
                      <td className="py-2.5 px-4">
                        <span className={r.status === 'attending' ? 'text-emerald-700 font-medium' : r.status === 'maybe' ? 'text-amber-700 font-medium' : 'text-rose-700 font-medium'}>
                          {r.status === 'attending' ? (isBn ? 'আসছি' : 'Attending') : r.status === 'maybe' ? (isBn ? 'সম্ভবত' : 'Maybe') : (isBn ? 'পারব না' : 'Declined')}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-mono">{r.guestCount}</td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-xs truncate">{r.message || '—'}</td>
                      <td className="py-2.5 px-4 text-slate-500 tabular-nums whitespace-nowrap">{formatDate(r.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
