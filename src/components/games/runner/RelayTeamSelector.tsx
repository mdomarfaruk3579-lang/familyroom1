import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Play, UserCheck, Sparkles, Layers, ShieldCheck } from 'lucide-react';
import { Member } from '../../../types';
import { GenerationRunner, RunnerConfig } from './types';

interface RelayTeamSelectorProps {
  members: Member[];
  playerConfig: RunnerConfig;
  onConfirmTeam: (team: GenerationRunner[]) => void;
  onBack: () => void;
}

export const RelayTeamSelector: React.FC<RelayTeamSelectorProps> = ({
  members,
  playerConfig,
  onConfirmTeam,
  onBack,
}) => {
  // Find potential parents, grandparents, elders
  const potentialParents = members.filter(
    (m) => m.type === 'son' || m.type === 'daughter' || m.type === 'spouse'
  );
  const potentialGrandparents = members.filter(
    (m) => m.type === 'grandpa' || m.type === 'grandma'
  );
  const allOtherMembers = members.filter(Boolean);

  const [selectedParentId, setSelectedParentId] = useState<string>(
    potentialParents[0]?.id || allOtherMembers[1]?.id || ''
  );
  const [selectedGrandparentId, setSelectedGrandparentId] = useState<string>(
    potentialGrandparents[0]?.id || allOtherMembers[0]?.id || ''
  );
  const [selectedElderId, setSelectedElderId] = useState<string>(
    potentialGrandparents[1]?.id || allOtherMembers[2]?.id || ''
  );

  const handleStartRelay = () => {
    const parentMember = members.find((m) => m.id === selectedParentId) || null;
    const grandparentMember = members.find((m) => m.id === selectedGrandparentId) || null;
    const elderMember = members.find((m) => m.id === selectedElderId) || null;

    const team: GenerationRunner[] = [
      // Gen 1: Player (Present)
      {
        eraId: 1,
        generationTitle: '১ম রানার (বর্তমান প্রজন্ম)',
        eraName: 'বর্তমান - আধুনিক ঢাকা',
        member: null,
        config: playerConfig,
      },
      // Gen 2: Parent (90s)
      {
        eraId: 2,
        generationTitle: '২য় রানার (পিতা/মাতা প্রজন্ম)',
        eraName: '৯০-এর দশক - রিকশার অলিগলি',
        member: parentMember,
        config: {
          gender: parentMember?.gender || 'male',
          hairStyle: 'classic',
          hairColor: '#262626',
          outfit: parentMember?.gender === 'female' ? 'saree' : 'shirt_pant',
          outfitColor: '#92400e',
          skinTone: '#e0ac69',
          faceDataUrl: parentMember?.photoUrl || null,
          faceScale: 1.0,
          faceOffsetY: 0,
          brightness: 1.0,
        },
      },
      // Gen 3: Grandparent (60s)
      {
        eraId: 3,
        generationTitle: '৩য় রানার (দাদা/দাদি প্রজন্ম)',
        eraName: '৬০-এর দশক - মেঠোপথ ও বাদল দিন',
        member: grandparentMember,
        config: {
          gender: grandparentMember?.gender || 'male',
          hairStyle: 'short',
          hairColor: '#525252',
          outfit: grandparentMember?.gender === 'female' ? 'saree' : 'panjabi',
          outfitColor: '#166534',
          skinTone: '#e0ac69',
          faceDataUrl: grandparentMember?.photoUrl || null,
          faceScale: 1.0,
          faceOffsetY: 0,
          brightness: 1.0,
        },
      },
      // Gen 4: Great-grandparent / Family Root (Old Days)
      {
        eraId: 4,
        generationTitle: '৪র্থ রানার (পূর্বপুরুষ প্রজন্ম)',
        eraName: 'পুরনো দিন - নদীর ঘাট ও পালতোলা নৌকা',
        member: elderMember,
        config: {
          gender: elderMember?.gender || 'male',
          hairStyle: 'short',
          hairColor: '#e5e5e5',
          outfit: elderMember?.gender === 'female' ? 'saree' : 'panjabi',
          outfitColor: '#78350f',
          skinTone: '#c68642',
          faceDataUrl: elderMember?.photoUrl || null,
          faceScale: 1.0,
          faceOffsetY: 0,
          brightness: 1.0,
        },
      },
    ];

    onConfirmTeam(team);
  };

  return (
    <div className="w-full max-w-4xl mx-auto min-w-0">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>অবতার সেটিংস</span>
        </button>

        <span className="text-xs text-slate-500 whitespace-nowrap">
          ধাপ ২ · রিলে দল
        </span>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,34,58,0.04)] min-w-0">
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] break-words">
            ৪ প্রজন্মের রিলে দল
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed break-words">
            প্রতিটি যুগের জন্য পরিবারের একজন সদস্য বেছে নিন।
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {/* Gen 1: Self */}
          <div className="bg-slate-50 border border-[#0E7C86]/60 rounded-xl p-3.5 flex flex-col justify-between min-w-0">
            <div>
              <div className="text-[11px] font-mono font-semibold text-[#0E7C86] mb-1">
                ১ম প্রজন্ম
              </div>
              <h3 className="font-serif font-bold text-[#0F223A] text-base break-words">
                আপনি নিজে
              </h3>
              <p className="text-[11px] text-slate-500 mb-3 break-words">বর্তমান · ঢাকা</p>

              <div className="w-14 h-14 rounded-full mx-auto border border-slate-200 overflow-hidden bg-white mb-2 flex items-center justify-center">
                {playerConfig.faceDataUrl ? (
                  <img
                    src={playerConfig.faceDataUrl}
                    alt="Player"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xl" aria-hidden="true">👤</span>
                )}
              </div>
            </div>
            <p className="text-[11px] text-center text-[#0E7C86] font-medium">
              কাস্টম অবতার
            </p>
          </div>

          {/* Gen 2: Parent */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0">
            <div>
              <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1">
                ২য় প্রজন্ম
              </div>
              <h3 className="font-serif font-bold text-[#0F223A] text-base break-words">
                পিতা / মাতা
              </h3>
              <p className="text-[11px] text-slate-500 mb-2.5 break-words">৯০-এর দশক</p>

              <select
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                className="w-full min-h-[40px] px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-[#0F223A] focus:outline-none focus:border-[#0E7C86] mb-2"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role || m.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-slate-600 leading-snug break-words">
              {members.find((m) => m.id === selectedParentId)?.name || 'সদস্য নির্বাচন করুন'}
            </div>
          </div>

          {/* Gen 3: Grandparent */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0">
            <div>
              <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1">
                ৩য় প্রজন্ম
              </div>
              <h3 className="font-serif font-bold text-[#0F223A] text-base break-words">
                দাদা / দাদি
              </h3>
              <p className="text-[11px] text-slate-500 mb-2.5 break-words">৬০-এর দশক</p>

              <select
                value={selectedGrandparentId}
                onChange={(e) => setSelectedGrandparentId(e.target.value)}
                className="w-full min-h-[40px] px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-[#0F223A] focus:outline-none focus:border-[#0E7C86] mb-2"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role || m.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-slate-600 leading-snug break-words">
              {members.find((m) => m.id === selectedGrandparentId)?.name || 'সদস্য নির্বাচন করুন'}
            </div>
          </div>

          {/* Gen 4: Great-grandparent / Elder */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0">
            <div>
              <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1">
                ৪র্থ প্রজন্ম
              </div>
              <h3 className="font-serif font-bold text-[#0F223A] text-base break-words">
                পূর্বপুরুষ
              </h3>
              <p className="text-[11px] text-slate-500 mb-2.5 break-words">পুরনো দিন</p>

              <select
                value={selectedElderId}
                onChange={(e) => setSelectedElderId(e.target.value)}
                className="w-full min-h-[40px] px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-[#0F223A] focus:outline-none focus:border-[#0E7C86] mb-2"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role || m.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-slate-600 leading-snug break-words">
              {members.find((m) => m.id === selectedElderId)?.name || 'সদস্য নির্বাচন করুন'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartRelay}
          className="w-full sm:w-auto sm:mx-auto flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-sm font-semibold min-h-[46px] px-8 rounded-xl transition cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current shrink-0" />
          <span>ফ্যামিলি রানার শুরু করুন</span>
        </button>
      </div>
    </div>
  );
};
