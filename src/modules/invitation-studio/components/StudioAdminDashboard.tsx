import React, { useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Search,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  Eye,
  Users,
  Globe,
  CheckCircle2,
  HelpCircle,
  XCircle,
  X,
  Phone,
  Calendar,
  MapPin,
} from 'lucide-react';
import {
  deleteAdminInvitation,
  deleteAdminRsvp,
  fetchAllAdminInvitations,
  fetchAllAdminRsvps,
} from '../services/invitationStore';
import { InvitationProject, InvitationRsvp, StudioLanguage } from '../types';

interface StudioAdminDashboardProps {
  lang: StudioLanguage;
  onNotify: (message: string) => void;
}

type AdminSubTab = 'invitations' | 'rsvps';
type RsvpStatusFilter = 'all' | 'attending' | 'maybe' | 'declined';

export const StudioAdminDashboard: React.FC<StudioAdminDashboardProps> = ({
  lang,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [invitations, setInvitations] = useState<InvitationProject[]>([]);
  const [rsvps, setRsvps] = useState<InvitationRsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subTab, setSubTab] = useState<AdminSubTab>('invitations');
  const [search, setSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState<RsvpStatusFilter>('all');
  const [selectedInvitation, setSelectedInvitation] = useState<InvitationProject | null>(null);
  const [confirmDeleteInvId, setConfirmDeleteInvId] = useState<string | null>(null);
  const [confirmDeleteRsvpId, setConfirmDeleteRsvpId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    try {
      const [invList, rsvpList] = await Promise.all([
        fetchAllAdminInvitations(),
        fetchAllAdminRsvps(),
      ]);
      setInvitations(invList);
      setRsvps(rsvpList);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const publishedCount = invitations.filter((i) => i.status === 'published').length;
    const totalViews = invitations.reduce((sum, i) => sum + (Number(i.viewCount) || 0), 0);
    const attendingRsvps = rsvps.filter((r) => r.status === 'attending');
    const attendingGuests = attendingRsvps.reduce((sum, r) => sum + (Number(r.guestCount) || 1), 0);
    const maybeCount = rsvps.filter((r) => r.status === 'maybe').length;
    const declinedCount = rsvps.filter((r) => r.status === 'declined').length;
    return {
      totalInvitations: invitations.length,
      publishedCount,
      totalViews,
      totalRsvps: rsvps.length,
      attendingGuests,
      attendingCount: attendingRsvps.length,
      maybeCount,
      declinedCount,
    };
  }, [invitations, rsvps]);

  const rsvpCountByInvitation = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rsvps) {
      map.set(r.invitationId, (map.get(r.invitationId) || 0) + 1);
    }
    return map;
  }, [rsvps]);

  const filteredInvitations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invitations;
    return invitations.filter((i) =>
      [i.title, i.shareSlug, i.ownerName, i.ownerEmail, i.categoryId, i.digitalData?.venueName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [invitations, search]);

  const filteredRsvps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rsvps.filter((r) => {
      if (rsvpFilter !== 'all' && r.status !== rsvpFilter) return false;
      if (!q) return true;
      return [r.guestName, r.phone, r.invitationTitle, r.shareSlug, r.message]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rsvps, search, rsvpFilter]);

  const handleCopyLink = async (slug?: string) => {
    if (!slug) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/invite/${slug}`);
      setCopiedSlug(slug);
      onNotify(isBn ? 'শেয়ারযোগ্য লিংক কপি হয়েছে।' : 'Shareable link copied.');
      setTimeout(() => setCopiedSlug(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleDeleteInvitation = async (inv: InvitationProject) => {
    setDeletingId(inv.id);
    try {
      await deleteAdminInvitation(inv.id, inv.shareSlug);
      setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
      setConfirmDeleteInvId(null);
      if (selectedInvitation?.id === inv.id) setSelectedInvitation(null);
      onNotify(isBn ? 'আমন্ত্রণটি মুছে ফেলা হয়েছে।' : 'Invitation deleted.');
    } catch {
      onNotify(isBn ? 'মুছতে সমস্যা হয়েছে, আবার চেষ্টা করুন।' : 'Could not delete invitation.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteRsvp = async (rsvpId: string) => {
    setDeletingId(rsvpId);
    try {
      await deleteAdminRsvp(rsvpId);
      setRsvps((prev) => prev.filter((item) => item.id !== rsvpId));
      setConfirmDeleteRsvpId(null);
      onNotify(isBn ? 'RSVP উত্তর মুছে ফেলা হয়েছে।' : 'RSVP deleted.');
    } catch {
      onNotify(isBn ? 'RSVP মুছতে সমস্যা হয়েছে।' : 'Could not delete RSVP.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return iso.slice(0, 10);
    }
  };

  const renderStatusBadge = (status: InvitationRsvp['status']) => {
    if (status === 'attending') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          {isBn ? 'আসছি' : 'Attending'}
        </span>
      );
    }
    if (status === 'maybe') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <HelpCircle className="w-3 h-3" />
          {isBn ? 'সম্ভবত' : 'Maybe'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3" />
        {isBn ? 'পারব না' : 'Declined'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2
            className="text-2xl sm:text-3xl font-bold text-slate-900"
            style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
          >
            {isBn ? 'অ্যাডমিন প্যানেল ও পরিসংখ্যান' : 'Studio Admin & Analytics'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {isBn
              ? 'সকল ব্যবহারকারীর প্রকাশিত ডিজিটাল আমন্ত্রণ, লিংক ভিউ ও RSVP উত্তর এক জায়গায় দেখুন ও পরিচালনা করুন।'
              : 'Monitor all published digital invitations, link views, and guest RSVP submissions across devices.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{isBn ? 'রিফ্রেশ করুন' : 'Refresh Data'}</span>
        </button>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { labelBn: 'মোট আমন্ত্রণ', labelEn: 'Invitations', value: stats.totalInvitations, icon: Globe, tone: 'text-slate-900' },
          { labelBn: 'প্রকাশিত লিংক', labelEn: 'Published', value: stats.publishedCount, icon: CheckCircle2, tone: 'text-[#0F766E]' },
          { labelBn: 'মোট ভিউ', labelEn: 'Total Views', value: stats.totalViews, icon: Eye, tone: 'text-indigo-700' },
          { labelBn: 'মোট RSVP', labelEn: 'Total RSVPs', value: stats.totalRsvps, icon: Users, tone: 'text-slate-900' },
          { labelBn: 'মোট অতিথি (আসছি)', labelEn: 'Guests Attending', value: stats.attendingGuests, icon: CheckCircle2, tone: 'text-emerald-700' },
          { labelBn: 'সম্ভবত / না', labelEn: 'Maybe / No', value: `${stats.maybeCount} / ${stats.declinedCount}`, icon: HelpCircle, tone: 'text-amber-700' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.labelEn} className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between mb-1.5">
                <Icon className="w-4 h-4 text-slate-400" />
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${card.tone}`}>
                {card.value}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                {isBn ? card.labelBn : card.labelEn}
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setSubTab('invitations')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                subTab === 'invitations' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBn ? `ডিজিটাল আমন্ত্রণ (${invitations.length})` : `Invitations (${invitations.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('rsvps')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                subTab === 'rsvps' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBn ? `RSVP তালিকা (${rsvps.length})` : `RSVPs (${rsvps.length})`}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {subTab === 'rsvps' && (
              <select
                value={rsvpFilter}
                onChange={(e) => setRsvpFilter(e.target.value as RsvpStatusFilter)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">{isBn ? 'সব অবস্থা' : 'All Statuses'}</option>
                <option value="attending">{isBn ? 'আসছি' : 'Attending'}</option>
                <option value="maybe">{isBn ? 'সম্ভবত' : 'Maybe'}</option>
                <option value="declined">{isBn ? 'পারব না' : 'Declined'}</option>
              </select>
            )}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isBn ? 'খুঁজুন...' : 'Search...'}
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#0F766E] animate-spin" />
          </div>
        ) : subTab === 'invitations' ? (
          filteredInvitations.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              {isBn ? 'কোনো ডিজিটাল আমন্ত্রণ পাওয়া যায়নি।' : 'No digital invitations found.'}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <tr>
                      <th className="px-4 py-3">{isBn ? 'শিরোনাম ও লিংক' : 'Title & Slug'}</th>
                      <th className="px-4 py-3">{isBn ? 'তৈরিকারী' : 'Creator'}</th>
                      <th className="px-4 py-3">{isBn ? 'তারিখ' : 'Event Date'}</th>
                      <th className="px-4 py-3 text-center">{isBn ? 'ভিউ' : 'Views'}</th>
                      <th className="px-4 py-3 text-center">RSVP</th>
                      <th className="px-4 py-3 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInvitations.map((inv) => {
                      const rCount = rsvpCountByInvitation.get(inv.id) || 0;
                      const isConfirming = confirmDeleteInvId === inv.id;
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{inv.title}</div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">/invite/{inv.shareSlug}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-800">{inv.ownerName || (isBn ? 'অতিথি' : 'Guest')}</div>
                            {inv.ownerEmail && (
                              <div className="text-[11px] text-slate-500">{inv.ownerEmail}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{formatDate(inv.eventDate || inv.digitalData?.eventDateIso)}</td>
                          <td className="px-4 py-3 text-center font-mono tabular-nums text-slate-800">{inv.viewCount || 0}</td>
                          <td className="px-4 py-3 text-center font-mono tabular-nums text-[#0F766E] font-semibold">{rCount}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedInvitation(inv)}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title={isBn ? 'বিস্তারিত' : 'Details'}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyLink(inv.shareSlug)}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title={isBn ? 'লিংক কপি' : 'Copy Link'}
                              >
                                {copiedSlug === inv.shareSlug ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                              {inv.shareSlug && (
                                <a
                                  href={`/invite/${inv.shareSlug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700"
                                  title={isBn ? 'লাইভ খুলুন' : 'Open Live'}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {isConfirming ? (
                                <div className="flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    disabled={deletingId === inv.id}
                                    onClick={() => handleDeleteInvitation(inv)}
                                    className="px-2 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer"
                                  >
                                    {isBn ? 'নিশ্চিত' : 'Yes'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteInvId(null)}
                                    className="px-2 py-1 rounded border border-slate-200 text-slate-600 cursor-pointer"
                                  >
                                    {isBn ? 'না' : 'No'}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteInvId(inv.id)}
                                  className="px-2 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title={isBn ? 'মুছে ফেলুন' : 'Delete'}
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

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredInvitations.map((inv) => {
                  const rCount = rsvpCountByInvitation.get(inv.id) || 0;
                  const isConfirming = confirmDeleteInvId === inv.id;
                  return (
                    <div key={inv.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{inv.title}</div>
                          <div className="text-[11px] font-mono text-slate-500 truncate">/invite/{inv.shareSlug}</div>
                        </div>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                          {inv.viewCount || 0} views • {rCount} RSVP
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {inv.ownerName || (isBn ? 'অতিথি' : 'Guest')} {inv.ownerEmail ? `(${inv.ownerEmail})` : ''} • {formatDate(inv.eventDate || inv.digitalData?.eventDateIso)}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedInvitation(inv)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-medium cursor-pointer"
                        >
                          {isBn ? 'বিস্তারিত' : 'Details'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(inv.shareSlug)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-medium cursor-pointer"
                        >
                          {copiedSlug === inv.shareSlug ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'লিংক কপি' : 'Copy')}
                        </button>
                        {inv.shareSlug && (
                          <a
                            href={`/invite/${inv.shareSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-medium"
                          >
                            {isBn ? 'খুলুন' : 'Open'}
                          </a>
                        )}
                        {isConfirming ? (
                          <div className="flex items-center gap-1 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleDeleteInvitation(inv)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                            >
                              {isBn ? 'মুছে ফেলুন' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInvId(null)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                            >
                              {isBn ? 'বাতিল' : 'Cancel'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteInvId(inv.id)}
                            className="ml-auto px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 font-medium cursor-pointer"
                          >
                            {isBn ? 'ডিলিট' : 'Delete'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )
        ) : filteredRsvps.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            {isBn ? 'কোনো RSVP উত্তর পাওয়া যায়নি।' : 'No RSVP submissions found.'}
          </div>
        ) : (
          <>
            {/* Desktop RSVP Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <tr>
                    <th className="px-4 py-3">{isBn ? 'অতিথির নাম ও ফোন' : 'Guest & Phone'}</th>
                    <th className="px-4 py-3">{isBn ? 'আমন্ত্রণ' : 'Invitation'}</th>
                    <th className="px-4 py-3">{isBn ? 'অবস্থা' : 'Status'}</th>
                    <th className="px-4 py-3 text-center">{isBn ? 'সংখ্যা' : 'Guests'}</th>
                    <th className="px-4 py-3">{isBn ? 'বার্তা' : 'Message'}</th>
                    <th className="px-4 py-3">{isBn ? 'তারিখ' : 'Submitted'}</th>
                    <th className="px-4 py-3 text-right">{isBn ? 'ডিলিট' : 'Delete'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRsvps.map((r) => {
                    const isConfirming = confirmDeleteRsvpId === r.id;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{r.guestName}</div>
                          {r.phone && (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3" /> {r.phone}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-800">{r.invitationTitle || r.invitationId}</div>
                          {r.shareSlug && (
                            <div className="text-[11px] font-mono text-slate-400">/invite/{r.shareSlug}</div>
                          )}
                        </td>
                        <td className="px-4 py-3">{renderStatusBadge(r.status)}</td>
                        <td className="px-4 py-3 text-center font-mono tabular-nums font-semibold text-slate-900">
                          {r.guestCount}
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[240px] break-words">
                          {r.message || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(r.submittedAt)}</td>
                        <td className="px-4 py-3 text-right">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === r.id}
                                onClick={() => handleDeleteRsvp(r.id)}
                                className="px-2 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer"
                              >
                                {isBn ? 'নিশ্চিত' : 'Yes'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRsvpId(null)}
                                className="px-2 py-1 rounded border border-slate-200 text-slate-600 cursor-pointer"
                              >
                                {isBn ? 'না' : 'No'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRsvpId(r.id)}
                              className="px-2 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile RSVP Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredRsvps.map((r) => {
                const isConfirming = confirmDeleteRsvpId === r.id;
                return (
                  <div key={r.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900">{r.guestName}</div>
                        <div className="text-[11px] text-slate-500">{r.phone || r.invitationTitle || r.invitationId}</div>
                      </div>
                      {renderStatusBadge(r.status)}
                    </div>
                    {r.message && (
                      <p className="text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2 break-words">
                        {r.message}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                      <span>{isBn ? `অতিথি: ${r.guestCount} জন` : `Guests: ${r.guestCount}`} • {formatDate(r.submittedAt)}</span>
                      {isConfirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteRsvp(r.id)}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer"
                          >
                            {isBn ? 'মুছে ফেলুন' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRsvpId(null)}
                            className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 cursor-pointer"
                          >
                            {isBn ? 'বাতিল' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRsvpId(r.id)}
                          className="text-rose-600 font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> {isBn ? 'ডিলিট' : 'Delete'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Invitation Detail Modal */}
      {selectedInvitation && (
        <div
          className="fixed inset-0 z-[10025] bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setSelectedInvitation(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full max-h-[85vh] overflow-y-auto studio-scroll p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedInvitation.title}</h3>
                <p className="text-xs font-mono text-slate-500 mt-0.5">/invite/{selectedInvitation.shareSlug}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvitation(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 rounded-lg p-3">
                <span className="text-slate-500 block">{isBn ? 'তৈরিকারী' : 'Creator'}</span>
                <span className="font-semibold text-slate-900">{selectedInvitation.ownerName || 'Guest'}</span>
                {selectedInvitation.ownerEmail && (
                  <span className="text-[11px] text-slate-500 block break-all">{selectedInvitation.ownerEmail}</span>
                )}
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <span className="text-slate-500 block">{isBn ? 'ভিউ ও RSVP' : 'Views & RSVPs'}</span>
                <span className="font-semibold text-slate-900 font-mono">
                  {selectedInvitation.viewCount || 0} views • {rsvpCountByInvitation.get(selectedInvitation.id) || 0} RSVPs
                </span>
              </div>
            </div>

            {selectedInvitation.digitalData && (
              <div className="space-y-2 text-xs text-slate-700">
                {selectedInvitation.digitalData.eventDateLabel && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <span>{selectedInvitation.digitalData.eventDateLabel}</span>
                  </div>
                )}
                {selectedInvitation.digitalData.venueName && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>
                      {selectedInvitation.digitalData.venueName}
                      {selectedInvitation.digitalData.venueAddress ? ` — ${selectedInvitation.digitalData.venueAddress}` : ''}
                    </span>
                  </div>
                )}
                {selectedInvitation.digitalData.story && (
                  <p className="bg-slate-50 rounded-lg p-3 text-slate-600 leading-relaxed">
                    {selectedInvitation.digitalData.story}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              {selectedInvitation.shareSlug && (
                <a
                  href={`/invite/${selectedInvitation.shareSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F766E] text-white text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isBn ? 'লাইভ দেখুন' : 'Open Live'}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => handleDeleteInvitation(selectedInvitation)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isBn ? 'মুছে ফেলুন' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
