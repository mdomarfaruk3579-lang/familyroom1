import React, { useState, useRef, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useLanguage } from '../LanguageContext';
import { LogOut, Settings, Users, Home, Image as ImageIcon, Info, ShieldCheck, Download, Loader2, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Member } from '../types';
import type { FamilyTreePdfDownloaderRef } from './FamilyTreePdfDownloader';

const FamilyTreePdfDownloader = lazy(() =>
  import('./FamilyTreePdfDownloader').then((m) => ({ default: m.FamilyTreePdfDownloader }))
);

export default function Navbar() {
  const { isAdmin, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [pdfMembers, setPdfMembers] = useState<Member[] | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const downloaderRef = useRef<FamilyTreePdfDownloaderRef>(null);

  const loadMembersForPdf = async (): Promise<Member[]> => {
    try {
      const cached = localStorage.getItem('family_members_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    try {
      const q = query(collection(db, 'members'), orderBy('order', 'asc'));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Member));
        try {
          localStorage.setItem('family_members_cache', JSON.stringify(data));
        } catch {}
        return data;
      }
    } catch {}
    return [];
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/login');
  };

  const handleDirectPdfDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadSuccess(false);
    setToastMessage('পিডিএফ প্রস্তুত ও সরাসরি ডিভাইসে ডাউনলোড হচ্ছে...');

    try {
      const loaded = await loadMembersForPdf();
      setPdfMembers(loaded);

      // Wait for lazy chunk and hidden PDF DOM to mount before capturing
      let attempts = 0;
      while (!downloaderRef.current && attempts < 40) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
      }
      await new Promise(resolve => setTimeout(resolve, 120));
      const success = await downloaderRef.current?.downloadPdf();
      
      if (success) {
        setDownloadSuccess(true);
        setToastMessage('পিডিএফ ফাইলটি সফলভাবে আপনার ডিভাইসে ডাউনলোড হয়েছে!');
        setTimeout(() => {
          setDownloadSuccess(false);
          setToastMessage(null);
        }, 3500);
      } else {
        setToastMessage('পিডিএফ ডাউনলোডে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
        setTimeout(() => setToastMessage(null), 3000);
      }
    } catch (err) {
      console.error('Error during direct PDF download:', err);
      setToastMessage('পিডিএফ ডাউনলোডে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setDownloading(false);
      // Immediately unmount heavy offscreen 3-page PDF DOM after export
      setPdfMembers(null);
    }
  };

  return (
    <>
      <motion.nav 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="glass-nav text-white px-3 sm:px-6 py-2.5 sm:py-3.5 flex justify-between items-center sticky top-0 z-50"
      >
        {/* Left side: Logo (Navigates to /login) + Site Name (Navigates to Home) */}
        <div data-tour="brand" className="flex items-center gap-2 sm:gap-3 shrink-0">
          <motion.button
            type="button"
            onClick={handleLogoClick}
            whileHover={{ scale: 1.08, rotate: 4 }}
            whileTap={{ scale: 0.94 }}
            title="অ্যাডমিন ভেরিফিকেশন পেজ"
            className="p-1.5 rounded-xl bg-white/12 hover:bg-amber-400/20 text-[#E5C97B] border border-amber-300/30 hover:border-amber-300/65 transition-all cursor-pointer focus:outline-none flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] shrink-0"
          >
            <Users className="w-5 h-5" />
          </motion.button>

          <Link 
            to="/" 
            title="হোমে ফিরে যান"
            className="font-serif font-bold tracking-wide hover:text-amber-200 transition-colors text-base sm:text-2xl text-stone-50 flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>{t('appTitle')}</span>
          </Link>
        </div>
        
        {/* Right side: Navigation, Direct PDF Download Button, Admin & Auth */}
        <div className="flex items-center gap-2 sm:gap-4 md:gap-5 shrink-0">
          <div className="flex items-center gap-2 sm:gap-4 md:gap-5 font-medium text-xs sm:text-sm md:text-base">
            <div data-tour="nav" className="flex items-center gap-2 sm:gap-4 md:gap-5">
            <Link to="/" className="flex items-center gap-1.5 hover:text-amber-200 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              <Home className="w-4 h-4 text-stone-200/85 group-hover:text-amber-200 transition-colors" />
              <span className="hidden sm:inline">{t('home')}</span>
              <span className="absolute -bottom-0.5 left-0 w-0 h-[1.5px] bg-gradient-to-r from-amber-300 to-amber-100 transition-all duration-300 group-hover:w-full rounded-full"></span>
            </Link>
            <Link to="/gallery" className="flex items-center gap-1.5 hover:text-amber-200 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              <ImageIcon className="w-4 h-4 text-stone-200/85 group-hover:text-amber-200 transition-colors" />
              <span className="hidden sm:inline">{t('gallery')}</span>
              <span className="absolute -bottom-0.5 left-0 w-0 h-[1.5px] bg-gradient-to-r from-amber-300 to-amber-100 transition-all duration-300 group-hover:w-full rounded-full"></span>
            </Link>
            <Link to="/about" className="flex items-center gap-1.5 hover:text-amber-200 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              <Info className="w-4 h-4 text-stone-200/85 group-hover:text-amber-200 transition-colors" />
              <span className="hidden sm:inline">{t('about')}</span>
              <span className="absolute -bottom-0.5 left-0 w-0 h-[1.5px] bg-gradient-to-r from-amber-300 to-amber-100 transition-all duration-300 group-hover:w-full rounded-full"></span>
            </Link>
            <Link to="/islamic" className="flex items-center gap-1.5 hover:text-amber-200 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              <span className="text-sm leading-none">🌙</span>
              <span className="hidden sm:inline">ইসলামিক</span>
              <span className="absolute -bottom-0.5 left-0 w-0 h-[1.5px] bg-gradient-to-r from-amber-300 to-amber-100 transition-all duration-300 group-hover:w-full rounded-full"></span>
            </Link>
            </div>

            {/* Direct PDF Download Button in Header */}
            <button
              data-tour="pdf"
              type="button"
              onClick={handleDirectPdfDownload}
              disabled={downloading}
              className={`glass-shimmer glass-shimmer-dark flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-all duration-200 active:scale-95 disabled:opacity-75 whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] ${
                downloadSuccess 
                  ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/55'
                  : downloading
                  ? 'bg-amber-400/25 text-amber-100 border-amber-300/60'
                  : 'bg-white/10 hover:bg-amber-400/25 text-amber-100 hover:text-white border-amber-300/45 hover:border-amber-200/80'
              }`}
              title="ক্লিক করলেই সম্পূর্ণ ফ্যামিলি ট্রি PDF সরাসরি আপনার ডিভাইসে ডাউনলোড হবে"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-200" />
                  <span className="hidden sm:inline">ডাউনলোড হচ্ছে...</span>
                </>
              ) : downloadSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="hidden sm:inline">সম্পন্ন!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-amber-200" />
                  <span className="hidden sm:inline">ট্রি PDF</span>
                </>
              )}
            </button>
          </div>

          {/* Admin Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {isAdmin ? (
              <div className="flex items-center gap-2">
                <Link 
                  to="/admin" 
                  className="flex items-center gap-1 bg-amber-400/20 text-amber-200 px-2.5 py-1 rounded-xl hover:bg-amber-400/30 transition-colors text-xs sm:text-sm font-semibold border border-amber-300/40 whitespace-nowrap shrink-0"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{t('admin')}</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-1.5 text-stone-200 hover:text-red-300 transition-colors rounded-xl hover:bg-white/10 cursor-pointer shrink-0"
                  title={t('logout')}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="p-1.5 rounded-xl text-stone-300 hover:text-amber-200 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                title="অ্যাডমিন লগইন"
              >
                <ShieldCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </Link>
            )}
          </div>
        </div>
      </motion.nav>

      {/* Direct Download Feedback Floating Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed top-16 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-2xl shadow-2xl font-medium text-xs sm:text-sm flex items-center gap-2.5 border ${
              downloadSuccess 
                ? 'bg-emerald-950/95 text-emerald-100 border-emerald-400/40' 
                : downloading
                ? 'bg-[#142E2E]/95 text-amber-100 border-amber-300/40'
                : 'bg-red-950/95 text-red-100 border-red-400/40'
            }`}
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin text-amber-300 shrink-0" />
            ) : downloadSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* On-demand Family Tree PDF Generator (mounted only while exporting) */}
      {pdfMembers && (
        <Suspense fallback={null}>
          <FamilyTreePdfDownloader
            ref={downloaderRef}
            members={pdfMembers}
          />
        </Suspense>
      )}
    </>
  );
}
