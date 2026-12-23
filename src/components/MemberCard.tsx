import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Member } from '../types';
import { Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';

interface MemberCardProps {
  key?: React.Key;
  member: Member;
  onClick?: () => void;
  onInfoClick?: (e: React.MouseEvent) => void;
  isActive?: boolean;
}

const MemberCard = memo(function MemberCard({ member, onClick, onInfoClick, isActive }: MemberCardProps) {
  const navigate = useNavigate();
  const { translateRole } = useLanguage();
  const seed = encodeURIComponent(member.name || member.role || 'family');
  const avatarStyle = member.gender === 'female' ? 'lorelei' : 'micah';
  const avatarUrl = `https://api.dicebear.com/9.x/${avatarStyle}/svg?seed=${seed}&backgroundColor=E3EDF5`;

  const handleCardClick = () => {
    if (onClick) onClick();
    else navigate(`/member/${member.id}`);
  };

  const handleInfoClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onInfoClick) onInfoClick(e);
    else navigate(`/member/${member.id}`);
  };

  return (
    <motion.div
      data-member-card={member.id}
      data-member-name={member.name || translateRole(member.role)}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: isActive ? 1.05 : 1 }}
      whileHover={{ y: -4, scale: isActive ? 1.07 : 1.05 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onClick={handleCardClick}
      className={`
        relative flex flex-col items-center justify-center p-1 w-[3.8rem] sm:w-20 md:w-24 h-18 sm:h-24 md:h-28
        rounded-2xl cursor-pointer group touch-manipulation select-none
        ${isActive
          ? 'glass-card-active text-[#FAF7F0] z-20'
          : 'glass-card text-[#0F223A]'
        }
      `}
    >
      {/* Clipped inner opal shimmer sweep & top frost rim */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 rounded-2xl pointer-events-none glass-shimmer ${
          isActive ? 'glass-shimmer-dark' : ''
        }`}
      >
        <div
          className={`absolute inset-x-1.5 top-0 h-px rounded-full ${
            isActive
              ? 'bg-gradient-to-r from-transparent via-[#F0D5A8]/85 to-transparent'
              : 'bg-gradient-to-r from-transparent via-white to-transparent'
          }`}
        />
        <div
          className={`absolute inset-0 rounded-2xl ${
            isActive
              ? 'bg-gradient-to-b from-white/14 via-transparent to-[#0EA5AD]/18'
              : 'bg-gradient-to-br from-white/50 via-transparent to-[#0E7C86]/[0.07]'
          }`}
        />
      </div>

      {/* Frosted Info Action Button */}
      <button
        type="button"
        onClick={handleInfoClick}
        className={`absolute -top-2 -right-2 p-1.5 rounded-full transition-colors duration-150 z-20 cursor-pointer touch-manipulation active:scale-90
          ${isActive
            ? 'bg-gradient-to-tr from-[#C88A5B] to-[#F0D5A8] text-[#0F223A] border border-amber-100/90 shadow-sm scale-105'
            : 'bg-white/95 hover:bg-white text-[#0F223A] border border-[#0F223A]/15 shadow-xs hover:border-[#0E7C86]/60'
          }
        `}
        title="View Profile"
        aria-label={`${member.name || translateRole(member.role)} প্রোফাইল দেখুন`}
      >
        <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>

      {/* Iridescent Glass-ringed Portrait */}
      <div
        className={`relative z-10 w-8 h-8 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full overflow-hidden mb-1 p-[2px] transition-all duration-500 group-hover:scale-105
          ${isActive
            ? 'bg-gradient-to-tr from-[#C88A5B] via-[#F0D5A8] to-[#38B2B8] shadow-[0_4px_18px_rgba(56,178,184,0.38)]'
            : 'bg-gradient-to-tr from-[#0E7C86]/45 via-white/95 to-[#C88A5B]/55 group-hover:from-[#0E7C86] group-hover:to-[#D9A76A] shadow-[0_4px_12px_rgba(15,34,58,0.12)]'
          }
        `}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-[#EEF3F8]">
          {member.photoUrl ? (
            <img
              src={member.photoUrl}
              alt={member.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
          ) : (
            <img
              src={avatarUrl}
              alt="Avatar"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover p-0.5 transition-transform duration-500 group-hover:scale-110"
            />
          )}
        </div>
      </div>

      {/* Name */}
      <h3
        className={`relative z-10 font-serif font-bold text-[10px] sm:text-xs md:text-sm text-center truncate w-full px-1 leading-tight ${
          isActive ? 'text-[#FAF3E6]' : 'text-[#0F223A]'
        }`}
      >
        {member.name || translateRole(member.role)}
      </h3>

      {/* Role & Clean Deceased Indicator */}
      <p
        className={`relative z-10 text-[8px] sm:text-[10px] md:text-[11px] mt-0.5 font-medium tracking-wide flex items-center justify-center gap-0.5 max-w-full px-0.5 truncate ${
          isActive ? 'text-[#A6E4E8]' : 'text-[#0E6D77]'
        }`}
      >
        <span className="truncate">{translateRole(member.role)}</span>
        {(member.isDeceased || member.deathYear) && (
          <span
            className={`text-[7px] sm:text-[8px] font-sans shrink-0 opacity-85 ${
              isActive ? 'text-stone-200' : 'text-slate-600'
            }`}
          >
            • {member.gender === 'female' ? 'মরহুমা' : 'মরহুম'}
          </span>
        )}
      </p>
    </motion.div>
  );
});

export default MemberCard;
