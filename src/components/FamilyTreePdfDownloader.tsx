import React, { forwardRef, useImperativeHandle, useRef, useMemo } from 'react';
import { Member } from '../types';
import { Sparkles, Users, Globe, Crown, Heart, Baby, Shield, MapPin, UserCheck } from 'lucide-react';
import { getCountryDisplay, isProbashi } from '../data/countries';

export interface FamilyTreePdfDownloaderRef {
  downloadPdf: () => Promise<boolean>;
}

interface FamilyTreePdfDownloaderProps {
  members: Member[];
}

interface LineageNode {
  member: Member;
  spouse?: Member;
  children: {
    member: Member;
    spouse?: Member;
    children: {
      member: Member;
      spouse?: Member;
      children: Member[];
    }[];
  }[];
}

const isOmarFaruk = (m: Member): boolean => {
  const name = (m.name || '').toLowerCase();
  const nameEn = (m.nameEn || '').toLowerCase();
  const email = (m.email || '').toLowerCase();
  return (
    email === 'mdomarfaruk3579@gmail.com' ||
    nameEn.includes('omar faruk') ||
    nameEn.includes('md omar') ||
    name.includes('ওমর ফারুক')
  );
};

const getUnmarriedRank = (role: string): number => {
  const r = role.trim().toLowerCase();
  if (!r || r === 'সদস্য' || r === 'member') return 99;
  if (r.includes('সভাপতি') && !r.includes('সহ') && !r.includes('উপ')) return 1;
  if (r.includes('সহ-সভাপতি') || r.includes('সহ সভাপতি') || r.includes('উপ-সভাপতি') || r.includes('vice')) return 2;
  if (r.includes('সাধারণ সম্পাদক') && !r.includes('যুগ্ম') && !r.includes('সহ')) return 3;
  if (r.includes('যুগ্ম') || r.includes('সহ-সম্পাদক') || r.includes('সহ সম্পাদক')) return 4;
  if (r.includes('সাংগঠনিক সম্পাদক')) return 5;
  if (r.includes('কোষাধ্যক্ষ')) return 6;
  if (r.includes('প্রচার সম্পাদক') || r.includes('দপ্তর সম্পাদক')) return 7;
  return 8;
};

const PDF_GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700&display=swap';

let cachedPdfFontEmbedCss: string | null = null;

const blobToDataUrl = (blob: Blob, url: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty font data URL'));
        return;
      }
      if (url.toLowerCase().includes('.woff2') && !result.startsWith('data:font/woff2')) {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? `data:font/woff2;base64,${result.slice(commaIdx + 1)}` : result);
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read font blob'));
    reader.readAsDataURL(blob);
  });

const buildInlinePdfFontCss = async (): Promise<string | undefined> => {
  if (cachedPdfFontEmbedCss) return cachedPdfFontEmbedCss;
  try {
    const res = await fetch(PDF_GOOGLE_FONTS_URL, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) return undefined;
    const rawCss = await res.text();
    const blockRegex = /(?:\/\*\s*([^*]+?)\s*\*\/\s*)?@font-face\s*\{[^}]+\}/gi;
    const keptBlocks: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = blockRegex.exec(rawCss)) !== null) {
      const subset = (match[1] || '').trim().toLowerCase();
      const block = match[0];
      // Keep only Bengali and Latin subsets to cover all Bangla/English text & punctuation while staying compact
      if (!subset || subset === 'bengali' || subset === 'latin') {
        keptBlocks.push(block.replace(/font-display\s*:\s*[^;]+;/i, 'font-display: block;'));
      }
    }
    if (keptBlocks.length === 0) return undefined;

    const urlCache = new Map<string, string>();
    const urlRegex = /url\(["']?(https:\/\/[^"')]+)["']?\)/g;

    const inlinedBlocks = await Promise.all(
      keptBlocks.map(async block => {
        const urls = Array.from(new Set(Array.from(block.matchAll(urlRegex), m => m[1])));
        let nextBlock = block;
        await Promise.all(
          urls.map(async fontUrl => {
            try {
              let dataUrl = urlCache.get(fontUrl);
              if (!dataUrl) {
                const fontRes = await fetch(fontUrl, { mode: 'cors', credentials: 'omit' });
                if (!fontRes.ok) return;
                const blob = await fontRes.blob();
                dataUrl = await blobToDataUrl(blob, fontUrl);
                urlCache.set(fontUrl, dataUrl);
              }
              nextBlock = nextBlock.split(fontUrl).join(dataUrl);
            } catch {}
          })
        );
        return nextBlock;
      })
    );

    const validBlocks = inlinedBlocks.filter(block => block.includes('data:font/') || block.includes('data:application/'));
    if (validBlocks.length > 0) {
      cachedPdfFontEmbedCss = validBlocks.join('\n');
      return cachedPdfFontEmbedCss;
    }
  } catch {}
  return undefined;
};

export const FamilyTreePdfDownloader = forwardRef<FamilyTreePdfDownloaderRef, FamilyTreePdfDownloaderProps>(
  ({ members }, ref) => {
    const page1Ref = useRef<HTMLDivElement>(null);
    const page2Ref = useRef<HTMLDivElement>(null);
    const page3Ref = useRef<HTMLDivElement>(null);

    // Grandparents
    const grandpas = useMemo(() => members.filter(m => m.type === 'head' || m.type === 'grandpa'), [members]);
    const grandmas = useMemo(() => members.filter(m => m.type === 'head' || m.type === 'grandma'), [members]);

    // 4 Sons & 5 Daughters
    const sons = useMemo(() => {
      return members
        .filter(m => m.type === 'son')
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    }, [members]);

    const daughters = useMemo(() => {
      return members
        .filter(m => m.type === 'daughter')
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    }, [members]);

    // Exact BFS family branch helper (matches Statistics.tsx)
    const getFamilyMembers = useMemo(() => (rootId: string) => {
      const familyIds = new Set<string>();
      const queue = [rootId];

      while (queue.length > 0) {
        const currentId = queue.shift()!;
        if (familyIds.has(currentId)) continue;

        familyIds.add(currentId);
        const currentMember = members.find(m => m.id === currentId);

        const memberSpouses = members.filter(
          m => m.spouseId === currentId || (currentMember?.spouseId && m.id === currentMember.spouseId)
        );
        memberSpouses.forEach(s => {
          if (!familyIds.has(s.id)) queue.push(s.id);
        });

        const children = members.filter(
          m => m.parentId === currentId || memberSpouses.some(s => m.parentId === s.id)
        );
        children.forEach(c => {
          if (!familyIds.has(c.id)) queue.push(c.id);
        });
      }

      return Array.from(familyIds)
        .map(id => members.find(m => m.id === id)!)
        .filter(Boolean);
    }, [members]);

    // All 17 Statistics categories for সদস্য বিন্যাস (100% synced with Statistics.tsx)
    const probashiMembers = useMemo(() => members.filter(m => isProbashi(m.currentlyLiveIn)), [members]);
    const deshiMembers = useMemo(() => members.filter(m => !isProbashi(m.currentlyLiveIn)), [members]);
    const maleMembers = useMemo(() => members.filter(m => m.gender === 'male'), [members]);
    const femaleMembers = useMemo(() => members.filter(m => m.gender === 'female'), [members]);
    const spouses = useMemo(() => members.filter(m => m.type === 'spouse'), [members]);
    const grandchildren = useMemo(() => members.filter(m => m.type === 'grandchild'), [members]);
    const greatGrandchildren = useMemo(
      () => members.filter(m => m.type === 'great-grandchild' || m.type === 'great-great-grandchild'),
      [members]
    );

    const sonsWives = useMemo(() => members.filter(m => {
      const isSpouseOfSon = sons.some(s => s.id === m.spouseId || s.spouseId === m.id);
      return isSpouseOfSon || (m.role && (m.role.includes('পুত্রবধূ') || m.role.includes('ছেলের বউ')));
    }), [members, sons]);

    const daughtersHusbands = useMemo(() => members.filter(m => {
      const isSpouseOfDaughter = daughters.some(d => d.id === m.spouseId || d.spouseId === m.id);
      return isSpouseOfDaughter || (m.role && (m.role.includes('জামাই') || m.role.includes('মেয়ের জামাই')));
    }), [members, daughters]);

    const grandchildrenSpouses = useMemo(() => members.filter(m => {
      const isSpouseOfGrandchild = grandchildren.some(g => g.id === m.spouseId || g.spouseId === m.id);
      const hasGcSpouseRole = m.role && (
        m.role.includes('নাতির বউ') ||
        m.role.includes('নাতনির জামাই') ||
        m.role.includes('নাতি/নাত্নির')
      );
      return isSpouseOfGrandchild || hasGcSpouseRole;
    }), [members, grandchildren]);

    const ourLineage = useMemo(() => {
      const familySet = new Set<string>();
      sons.forEach(son => {
        getFamilyMembers(son.id).forEach(m => familySet.add(m.id));
      });
      return Array.from(familySet).map(id => members.find(m => m.id === id)!).filter(Boolean);
    }, [members, sons, getFamilyMembers]);

    const auntsLineage = useMemo(() => {
      const familySet = new Set<string>();
      daughters.forEach(daughter => {
        getFamilyMembers(daughter.id).forEach(m => familySet.add(m.id));
      });
      return Array.from(familySet).map(id => members.find(m => m.id === id)!).filter(Boolean);
    }, [members, daughters, getFamilyMembers]);

    const childrenMembers = useMemo(
      () => members.filter(m => Boolean(m.isChild) || m.childAgeCategory === '৮ বছরের কম'),
      [members]
    );

    const unmarriedMembers = useMemo(() => {
      const rawList = members.filter(m => {
        const status = (m.maritalStatus || '').trim().toLowerCase();
        if (status) {
          return status.includes('অবিবাহিত') || status.includes('unmarried') || status.includes('single');
        }
        if (m.unmarriedRole && m.unmarriedRole.trim()) return true;
        if (isOmarFaruk(m)) return true;
        const hasSpouse = Boolean(m.spouseId) || members.some(o => o.spouseId === m.id);
        if (hasSpouse || m.marriageDate) return false;
        return m.type !== 'spouse' && m.type !== 'grandpa' && m.type !== 'grandma' && m.type !== 'head';
      });

      const hasExplicitPresident = rawList.some(m => {
        const r = (m.unmarriedRole || '').trim();
        return r.includes('সভাপতি') && !r.includes('সহ') && !r.includes('উপ');
      });

      return rawList
        .map(m => {
          let effectiveRole = (m.unmarriedRole || '').trim();
          if (!effectiveRole) {
            effectiveRole = !hasExplicitPresident && isOmarFaruk(m)
              ? 'সভাপতি, অবিবাহিত সংঘ'
              : 'সদস্য';
          }
          return {
            member: m,
            effectiveRole,
            rank: getUnmarriedRank(effectiveRole),
            customOrder: typeof m.unmarriedOrder === 'number' ? m.unmarriedOrder : 999,
          };
        })
        .sort((a, b) => {
          if (a.rank !== b.rank) return a.rank - b.rank;
          if (a.customOrder !== b.customOrder) return a.customOrder - b.customOrder;
          return (a.member.order || 999) - (b.member.order || 999);
        });
    }, [members]);

    // Country-grouped probashi breakdown
    const probashiByCountry = useMemo(() => {
      const map = new Map<string, { flag: string; name: string; members: Member[] }>();
      probashiMembers.forEach(m => {
        const info = getCountryDisplay(m.currentlyLiveIn);
        const key = info.name || m.currentlyLiveIn || 'অন্যান্য দেশ';
        const existing = map.get(key);
        if (existing) {
          existing.members.push(m);
        } else {
          map.set(key, { flag: info.flag, name: key, members: [m] });
        }
      });
      return Array.from(map.values()).sort((a, b) => b.members.length - a.members.length);
    }, [probashiMembers]);

    // Build orderly lineage for a branch root (son or daughter)
    const buildLineage = (root: Member): LineageNode => {
      const rootSpouse = members.find(m =>
        m.spouseId === root.id || (root.spouseId && m.id === root.spouseId)
      );

      const childList = members.filter(m =>
        (m.parentId === root.id || (rootSpouse && m.parentId === rootSpouse.id)) &&
        (m.type === 'grandchild' || m.type === 'son' || m.type === 'daughter')
      ).sort((a, b) => (a.order || 0) - (b.order || 0));

      const children = childList.map(child => {
        const childSpouse = members.find(m =>
          m.spouseId === child.id || (child.spouseId && m.id === child.spouseId)
        );

        const grandChildrenMembers = members.filter(m =>
          (m.parentId === child.id || (childSpouse && m.parentId === childSpouse.id)) &&
          (m.type === 'great-grandchild' || m.type === 'grandchild')
        ).sort((a, b) => (a.order || 0) - (b.order || 0));

        const grandChildren = grandChildrenMembers.map(gc => {
          const gcSpouse = members.find(m =>
            m.spouseId === gc.id || (gc.spouseId && m.id === gc.spouseId)
          );
          const greatGrandChildrenList = members.filter(m =>
            (m.parentId === gc.id || (gcSpouse && m.parentId === gcSpouse.id))
          ).sort((a, b) => (a.order || 0) - (b.order || 0));

          return {
            member: gc,
            spouse: gcSpouse,
            children: greatGrandChildrenList
          };
        });

        return {
          member: child,
          spouse: childSpouse,
          children: grandChildren
        };
      });

      return {
        member: root,
        spouse: rootSpouse,
        children
      };
    };

    const sonLineages = useMemo(() => sons.map(buildLineage), [sons, members]);
    const daughterLineages = useMemo(() => daughters.map(buildLineage), [daughters, members]);

    const pct = (count: number) =>
      members.length > 0 ? `${Math.round((count / members.length) * 100)}%` : '0%';

    const totalParentsAndBranches = ourLineage.length + auntsLineage.length;
    const ourLineageShare = totalParentsAndBranches > 0 ? Math.round((ourLineage.length / totalParentsAndBranches) * 100) : 50;
    const auntsLineageShare = totalParentsAndBranches > 0 ? 100 - ourLineageShare : 50;

    // 17 complete distribution cards matching Statistics.tsx
    const distributionStats = useMemo(() => [
      { label: 'মোট সদস্য', sub: 'সর্বমোট নিবন্ধিত', value: members.length, share: '১০০%', accent: '#E8C99B', bg: '#0E2440', text: '#FFFFFF' },
      { label: 'অবিবাহিত সংঘ', sub: 'পদ অনুযায়ী তালিকাভুক্ত', value: unmarriedMembers.length, share: pct(unmarriedMembers.length), accent: '#5EEAD4', bg: '#0D3D4A', text: '#FFFFFF' },
      { label: 'আমাদের বংশ', sub: '৪ ছেলের পরিবার', value: ourLineage.length, share: pct(ourLineage.length), accent: '#FCD34D', bg: '#152F4E', text: '#FFFFFF' },
      { label: 'ফুফুদের বংশ', sub: '৫ মেয়ের পরিবার', value: auntsLineage.length, share: pct(auntsLineage.length), accent: '#F9A8D4', bg: '#3A1934', text: '#FFFFFF' },
      { label: 'ছেলেদের বউ', sub: 'পুত্রবধূবৃন্দ', value: sonsWives.length, share: pct(sonsWives.length), accent: '#FDE68A', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'মেয়েদের জামাই', sub: 'জামাতাবৃন্দ', value: daughtersHusbands.length, share: pct(daughtersHusbands.length), accent: '#7DD3FC', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'নাতি/নাত্নির বউ/জামাই', sub: 'পরবর্তী প্রজন্মের সঙ্গী', value: grandchildrenSpouses.length, share: pct(grandchildrenSpouses.length), accent: '#FDBA74', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'শিশু (৮ বছরের কম)', sub: 'পরিবারের কনিষ্ঠতম', value: childrenMembers.length, share: pct(childrenMembers.length), accent: '#6EE7B7', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'দাদা-দাদি', sub: 'মূল অভিভাবক', value: grandpas.length + grandmas.length, share: pct(grandpas.length + grandmas.length), accent: '#E8C99B', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'ছেলে', sub: 'পুত্র সন্তান', value: sons.length, share: pct(sons.length), accent: '#38BDF8', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'মেয়ে', sub: 'কন্যা সন্তান', value: daughters.length, share: pct(daughters.length), accent: '#FB7185', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'প্রবাসী', sub: `দেশে আছেন ${deshiMembers.length} জন`, value: probashiMembers.length, share: pct(probashiMembers.length), accent: '#10B981', bg: '#ECFDF5', text: '#064E3B' },
      { label: 'স্ত্রী/স্বামী', sub: 'বিবাহসূত্রে যুক্ত', value: spouses.length, share: pct(spouses.length), accent: '#C084FC', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'নাতি-নাতনি', sub: 'তৃতীয় প্রজন্ম', value: grandchildren.length, share: pct(grandchildren.length), accent: '#0E7C86', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'নাতি-নাতনির সন্তান', sub: 'চতুর্থ+ প্রজন্ম', value: greatGrandchildren.length, share: pct(greatGrandchildren.length), accent: '#D97706', bg: '#FFFFFF', text: '#0F223A' },
      { label: 'পুরুষ', sub: 'মোট পুরুষ সদস্য', value: maleMembers.length, share: pct(maleMembers.length), accent: '#0284C7', bg: '#F0F9FF', text: '#0C4A6E' },
      { label: 'মহিলা', sub: 'মোট নারী সদস্য', value: femaleMembers.length, share: pct(femaleMembers.length), accent: '#E11D48', bg: '#FFF1F2', text: '#881337' },
    ], [
      members.length, unmarriedMembers.length, ourLineage.length, auntsLineage.length,
      sonsWives.length, daughtersHusbands.length, grandchildrenSpouses.length, childrenMembers.length,
      grandpas.length, grandmas.length, sons.length, daughters.length, probashiMembers.length,
      deshiMembers.length, spouses.length, grandchildren.length, greatGrandchildren.length,
      maleMembers.length, femaleMembers.length
    ]);

    const waitForPaint = () =>
      new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

    const ensureBengaliFontsLoaded = async () => {
      if (typeof document === 'undefined' || !document.fonts) return;
      try {
        await Promise.allSettled([
          document.fonts.load('400 14px "Hind Siliguri"'),
          document.fonts.load('500 14px "Hind Siliguri"'),
          document.fonts.load('600 16px "Hind Siliguri"'),
          document.fonts.load('700 18px "Hind Siliguri"'),
          document.fonts.load('600 20px "Noto Serif Bengali"'),
          document.fonts.load('700 28px "Noto Serif Bengali"'),
        ]);
        await document.fonts.ready;
      } catch {}
    };

    const getPdfFontEmbedCss = async (node: HTMLDivElement): Promise<string | undefined> => {
      const inlineCss = await buildInlinePdfFontCss();
      if (inlineCss) return inlineCss;
      try {
        const { getFontEmbedCSS } = await import('html-to-image');
        const css = await getFontEmbedCSS(node, { preferredFontFormat: 'woff2' });
        if (css && (css.includes('data:font/') || css.includes('data:application/'))) {
          return css;
        }
      } catch {}
      // Never return raw external Google Fonts URLs (blocked inside SVG foreignObject)
      return undefined;
    };

    const capturePage = async (
      node: HTMLDivElement,
      label: string,
      fontEmbedCSS?: string
    ): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' }> => {
      const { toPng, toJpeg } = await import('html-to-image');
      await waitForPaint();

      const captureWidth = 1500;
      const rectHeight = Math.ceil(node.getBoundingClientRect().height);
      const captureHeight = Math.max(1060, rectHeight + 4, Math.ceil(node.scrollHeight) + 8);

      const baseOptions = {
        backgroundColor: '#FAF8F4',
        width: captureWidth,
        height: captureHeight,
        canvasWidth: captureWidth * 2,
        canvasHeight: captureHeight * 2,
        pixelRatio: 2,
        skipAutoScale: true,
        cacheBust: false,
        skipFonts: fontEmbedCSS ? false : true,
        fontEmbedCSS,
        style: {
          margin: '0',
          opacity: '1',
          visibility: 'visible',
          transform: 'none',
          boxSizing: 'border-box',
          fontFamily: "'Hind Siliguri', sans-serif",
          lineHeight: '1.5',
          letterSpacing: '0px',
          wordSpacing: '0px',
          fontKerning: 'normal',
          textRendering: 'geometricPrecision',
          WebkitFontSmoothing: 'antialiased',
        } as Record<string, string>,
      };

      try {
        const dataUrl = await toPng(node, baseOptions);
        return { dataUrl, format: 'PNG' };
      } catch (err) {
        console.warn(`PNG capture failed for ${label}, retrying JPEG:`, err);
        const dataUrl = await toJpeg(node, {
          ...baseOptions,
          quality: 0.96,
          pixelRatio: 1.75,
          canvasWidth: Math.round(captureWidth * 1.75),
          canvasHeight: Math.round(captureHeight * 1.75),
        });
        return { dataUrl, format: 'JPEG' };
      }
    };

    const loadImage = (src: string, label: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load ${label} JPEG`));
        img.src = src;
      });

    useImperativeHandle(ref, () => ({
      async downloadPdf(): Promise<boolean> {
        if (!page1Ref.current || !page2Ref.current || !page3Ref.current) return false;

        try {
          await ensureBengaliFontsLoaded();
          const fontEmbedCSS = await getPdfFontEmbedCss(page1Ref.current);

          const shot1 = await capturePage(page1Ref.current, 'Page 1', fontEmbedCSS);
          const shot2 = await capturePage(page2Ref.current, 'Page 2', fontEmbedCSS);
          const shot3 = await capturePage(page3Ref.current, 'Page 3', fontEmbedCSS);

          if (!shot1.dataUrl || !shot2.dataUrl || !shot3.dataUrl) {
            throw new Error('Failed to render PDF page images');
          }

          const [img1, img2, img3] = await Promise.all([
            loadImage(shot1.dataUrl, 'Page 1'),
            loadImage(shot2.dataUrl, 'Page 2'),
            loadImage(shot3.dataUrl, 'Page 3'),
          ]);

          const { default: jsPDF } = await import('jspdf');
          const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a3'
          });

          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = pdf.internal.pageSize.getHeight();

          const addFitPage = (
            img: HTMLImageElement,
            shot: { dataUrl: string; format: 'PNG' | 'JPEG' },
            first = false
          ) => {
            if (!first) pdf.addPage();
            const ratioHeight = (img.naturalHeight * pdfWidth) / img.naturalWidth;
            let drawWidth = pdfWidth;
            let drawHeight = ratioHeight;
            let offsetX = 0;
            let offsetY = 0;

            if (drawHeight > pdfHeight) {
              drawHeight = pdfHeight;
              drawWidth = (img.naturalWidth * pdfHeight) / img.naturalHeight;
              offsetX = (pdfWidth - drawWidth) / 2;
            } else {
              offsetY = (pdfHeight - drawHeight) / 2;
            }

            pdf.addImage(shot.dataUrl, shot.format, offsetX, offsetY, drawWidth, drawHeight, undefined, 'FAST');
          };

          addFitPage(img1, shot1, true);
          addFitPage(img2, shot2);
          addFitPage(img3, shot3);

          pdf.save('Family_Tree_Full_List.pdf');
          return true;
        } catch (error) {
          console.error('PDF direct download failed:', error);
          return false;
        }
      }
    }));

    const downloadDateText = new Date().toLocaleDateString('bn-BD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const visibleUnmarried = unmarriedMembers.slice(0, 26);
    const hiddenUnmarriedCount = Math.max(0, unmarriedMembers.length - visibleUnmarried.length);

    const pdfBaseFont: React.CSSProperties = {
      fontFamily: "'Hind Siliguri', sans-serif",
      lineHeight: 1.5,
      letterSpacing: '0px',
      wordSpacing: '0px',
      fontKerning: 'normal',
      textRendering: 'geometricPrecision',
      WebkitFontSmoothing: 'antialiased',
    };

    const pdfSerifFont: React.CSSProperties = {
      fontFamily: "'Noto Serif Bengali', 'Hind Siliguri', Georgia, serif",
      lineHeight: 1.45,
      letterSpacing: '0px',
      wordSpacing: '0px',
      fontKerning: 'normal',
      textRendering: 'geometricPrecision',
      textWrap: 'wrap',
    };

    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: '-12000px',
          width: '1500px',
          pointerEvents: 'none',
          zIndex: -10,
          opacity: 1,
          visibility: 'visible',
        }}
        aria-hidden="true"
      >
        <div style={{ width: '1500px', opacity: 1, ...pdfBaseFont }}>
        {/* ========================================================================= */}
        {/* PAGE 1: GRANDPARENTS & 4 SONS                                             */}
        {/* ========================================================================= */}
        <div
          ref={page1Ref}
          style={{
            width: '1500px',
            minHeight: '1040px',
            backgroundColor: '#FAF8F4',
            color: '#0F223A',
            boxSizing: 'border-box',
            ...pdfBaseFont,
          }}
          className="p-8 rounded-2xl border-2 border-[#D4C3A3] flex flex-col justify-between mb-8"
        >
          {/* Document Header - Page 1 */}
          <div
            style={{
              background: 'linear-gradient(125deg, #09182D 0%, #0F2B48 52%, #0C525E 100%)',
            }}
            className="text-center p-6 mb-6 rounded-2xl text-white border border-[#E8C99B]/55"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-[#E8C99B] font-bold text-xs leading-normal mb-2 border border-[#E8C99B]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#E8C99B] shrink-0" />
              <span>পারিবারিক ঐতিহ্য ও বংশপরম্পরা • FAMILY ARCHIVE</span>
            </div>
            <h1 style={pdfSerifFont} className="text-3xl font-bold text-[#FFF7EA] mb-1.5">
              হাজী মোঃ সামছুজ্জোহা ও কুতুরের নেসা পরিবার
            </h1>
            <p className="text-sm text-[#CBE7EA] font-medium leading-relaxed">
              সম্পূর্ণ বংশলতিকা ও পারিবারিক বিবরণী (দাদা-দাদি ও ৪ জন ছেলে) • পৃষ্ঠা ১
            </p>
            <p className="text-[11px] text-[#E8C99B]/85 leading-normal mt-1">
              ডাউনলোড তারিখ: {downloadDateText} • মোট সদস্য: {members.length} জন
            </p>
          </div>

          {/* 1. Dada-Dadi Section */}
          <div className="mb-6">
            <div
              style={{
                background: 'linear-gradient(135deg, #0C223B 0%, #133B52 55%, #0D4B55 100%)',
              }}
              className="max-w-2xl mx-auto text-white p-4 rounded-2xl border-2 border-[#E8C99B]/70 text-center"
            >
              <div className="inline-block px-3.5 py-1 rounded-full bg-[#E8C99B]/20 text-[#F3DFB8] text-[11px] font-bold leading-normal mb-2 border border-[#E8C99B]/40">
                মূল অভিভাবক (Grandparents)
              </div>
              <div className="flex items-center justify-center gap-8 text-center">
                <div>
                  <h3 style={pdfSerifFont} className="font-bold text-xl text-[#FCECC8]">
                    {grandpas[0]?.name || 'মরহুম হাজী মোঃ সামছুজ্জোহা'}
                  </h3>
                  <p className="text-xs text-[#C7DCE3] font-medium leading-normal mt-0.5">দাদা (পরিবারের প্রতিষ্ঠাতা)</p>
                  {grandpas[0]?.currentlyLiveIn && grandpas[0]?.currentlyLiveIn !== 'Bangladesh' && (
                    <span className="text-[10px] text-emerald-300 leading-normal">
                      {getCountryDisplay(grandpas[0].currentlyLiveIn).flag} {getCountryDisplay(grandpas[0].currentlyLiveIn).name}
                    </span>
                  )}
                </div>

                <div className="text-2xl text-[#E8C99B] font-bold">✦</div>

                <div>
                  <h3 style={pdfSerifFont} className="font-bold text-xl text-[#FCECC8]">
                    {grandmas[0]?.name || 'মরহুমা কুতুরের নেসা'}
                  </h3>
                  <p className="text-xs text-[#C7DCE3] font-medium leading-normal mt-0.5">দাদি (পরিবারের রত্নগর্ভা)</p>
                  {grandmas[0]?.currentlyLiveIn && grandmas[0]?.currentlyLiveIn !== 'Bangladesh' && (
                    <span className="text-[10px] text-emerald-300 leading-normal">
                      {getCountryDisplay(grandmas[0].currentlyLiveIn).flag} {getCountryDisplay(grandmas[0].currentlyLiveIn).name}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. 4 Boxes for 4 Sons */}
          <div className="mb-4 flex-1">
            <div className="flex items-center justify-between mb-4 pb-2 border-b-2 border-[#C88A5B]/50">
              <h2 style={pdfSerifFont} className="text-xl font-bold text-[#0F223A] flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#0E7C86] inline-block shrink-0"></span>
                <span>১ম সারি: ৪ জন ছেলে ও তাদের পরিবার</span>
              </h2>
              <span className="text-xs font-bold text-[#0C3848] bg-[#E2F2F3] px-3 py-1 rounded-full border border-[#0E7C86]/30 leading-normal">
                মোট {sons.length}টি পরিবার • আমাদের বংশ: {ourLineage.length} জন
              </span>
            </div>

            <div className="grid grid-cols-4 gap-4 items-stretch">
              {sonLineages.map((item, idx) => {
                const sonCountry = getCountryDisplay(item.member.currentlyLiveIn);
                return (
                  <div
                    key={item.member.id}
                    className="bg-white rounded-2xl border-2 border-[#CBD6DF] overflow-hidden flex flex-col"
                  >
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #0B1D36 0%, #123952 60%, #0E5D68 100%)',
                      }}
                      className="text-white p-3.5 text-center border-b-2 border-[#E8C99B]"
                    >
                      <span className="text-[11px] font-bold text-[#E8C99B] leading-normal block mb-0.5">
                        {idx === 0 ? '১ম ছেলে (বড় ছেলে)' : idx === 1 ? '২য় ছেলে (মেজো ছেলে)' : idx === 2 ? '৩য় ছেলে (সেজো ছেলে)' : '৪র্থ ছেলে (ছোট ছেলে)'}
                      </span>
                      <h3 style={pdfSerifFont} className="font-bold text-base text-white mt-0.5 break-words">
                        {item.member.name}
                      </h3>
                      {item.member.currentlyLiveIn && item.member.currentlyLiveIn !== 'Bangladesh' && (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-950 text-emerald-300 px-2 py-1 rounded-full mt-1.5 border border-emerald-400/40 leading-normal">
                          <span>{sonCountry.flag}</span> <span>{sonCountry.name}</span>
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 space-y-3 text-xs text-slate-800 bg-[#FCFBF8] flex-1">
                      <div className="p-2.5 rounded-xl bg-[#FDF5E6] border border-[#E8C99B]">
                        <span className="text-[10px] font-bold text-[#8A5B2C] block mb-0.5">স্ত্রী (Spouse):</span>
                        <div className="font-bold text-[#0F223A] text-xs break-words leading-relaxed">
                          {item.spouse ? item.spouse.name : 'যোগ করা হয়নি'}
                        </div>
                        {item.spouse?.currentlyLiveIn && item.spouse?.currentlyLiveIn !== 'Bangladesh' && (
                          <span className="text-[10px] text-emerald-800 font-medium">
                            {getCountryDisplay(item.spouse.currentlyLiveIn).flag} {getCountryDisplay(item.spouse.currentlyLiveIn).name}
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] font-bold text-[#0F223A] mb-1.5 flex items-center justify-between">
                          <span>সন্তান ও বংশধর:</span>
                          <span className="text-slate-600 font-semibold">({item.children.length} জন)</span>
                        </div>

                        {item.children.length === 0 ? (
                          <p className="text-[11px] text-slate-500 italic">কোনো সন্তানের তথ্য নেই</p>
                        ) : (
                          <div className="space-y-2">
                            {item.children.map((c, cIdx) => {
                              const childCountry = getCountryDisplay(c.member.currentlyLiveIn);
                              return (
                                <div key={c.member.id} className="p-2.5 bg-white rounded-xl border border-slate-200">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="font-bold text-[#0F223A] text-xs leading-relaxed break-words flex-1 min-w-0">
                                      {cIdx + 1}. {c.member.name}
                                    </div>
                                    <span className="text-[10px] bg-[#EEF4F7] text-[#28485C] px-1.5 py-0.5 rounded font-medium leading-normal shrink-0 whitespace-nowrap">
                                      {c.member.role || 'সন্তান'}
                                    </span>
                                  </div>

                                  {c.member.currentlyLiveIn && c.member.currentlyLiveIn !== 'Bangladesh' && (
                                    <div className="text-[10px] text-emerald-700 font-medium mt-0.5">
                                      {childCountry.flag} {childCountry.name}
                                    </div>
                                  )}

                                  {c.spouse && (
                                    <div className="mt-1 pl-2 text-[11px] text-slate-600 border-l-2 border-[#E8C99B] leading-relaxed break-words">
                                      স্ত্রী/স্বামী: <strong className="text-[#0F223A]">{c.spouse.name}</strong>
                                    </div>
                                  )}

                                  {c.children.length > 0 && (
                                    <div className="mt-1.5 pt-1 border-t border-slate-100 pl-2 space-y-1">
                                      <span className="text-[10px] text-slate-500 font-semibold block">নাতি-নাতনি:</span>
                                      {c.children.map(gc => (
                                        <div key={gc.member.id} className="text-[10.5px] text-slate-700 pl-1.5 border-l border-[#0E7C86] leading-relaxed break-words">
                                          • {gc.member.name}
                                          {gc.spouse && <span className="text-slate-500"> (স্ত্রী/স্বামী: {gc.spouse.name})</span>}
                                          {gc.children.length > 0 && (
                                            <div className="text-[10px] text-slate-600 pl-2 leading-relaxed">
                                              সন্তান: {gc.children.map(ggc => ggc.name).join(', ')}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Page 1 Footer */}
          <div className="mt-4 pt-3 border-t border-[#D8CEBE] text-center text-xs text-slate-600 flex justify-between items-center leading-normal">
            <span>পারিবারিক ওয়েবসাইট ও সংরক্ষণাগার (Family Room Archive)</span>
            <span style={pdfSerifFont} className="text-[#0F223A] font-bold">ঐক্য, সম্প্রীতি ও চিরন্তন ভালোবাসা</span>
            <span className="font-bold text-[#0F223A]">পৃষ্ঠা ১ এর ৩</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PAGE 2: 5 DAUGHTERS                                                       */}
        {/* ========================================================================= */}
        <div
          ref={page2Ref}
          style={{
            width: '1500px',
            minHeight: '1040px',
            backgroundColor: '#FAF8F4',
            color: '#0F223A',
            boxSizing: 'border-box',
            ...pdfBaseFont,
          }}
          className="p-8 rounded-2xl border-2 border-[#D4C3A3] flex flex-col justify-between mb-8"
        >
          {/* Document Header - Page 2 */}
          <div
            style={{
              background: 'linear-gradient(125deg, #270A1B 0%, #3F1630 50%, #10324C 100%)',
            }}
            className="text-center p-6 mb-6 rounded-2xl text-white border border-[#E8C99B]/55"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-[#F5D6B3] font-bold text-xs leading-normal mb-2 border border-[#E8C99B]/40">
              <Heart className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <span>ফুফুদের বংশ ও কন্যা সন্তানদের পরিবার</span>
            </div>
            <h1 style={pdfSerifFont} className="text-3xl font-bold text-[#FFF7EA] mb-1">
              হাজী মোঃ সামছুজ্জোহা ও কুতুরের নেসা পরিবার
            </h1>
            <p className="text-sm text-[#F4D8DF] font-medium leading-relaxed">
              কন্যা সন্তান ও তাদের পরিবারসমূহের বিস্তারিত তালিকা • পৃষ্ঠা ২
            </p>
          </div>

          {/* 5 Boxes for 5 Daughters */}
          <div className="mb-4 flex-1">
            <div className="flex items-center justify-between mb-4 pb-2 border-b-2 border-rose-400/50">
              <h2 style={pdfSerifFont} className="text-xl font-bold text-[#0F223A] flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-600 inline-block shrink-0"></span>
                <span>২য় সারি: ৫ জন মেয়ে ও তাদের পরিবার</span>
              </h2>
              <span className="text-xs font-bold text-rose-900 bg-rose-50 px-3 py-1 rounded-full border border-rose-200 leading-normal">
                মোট {daughters.length}টি পরিবার • ফুফুদের বংশ: {auntsLineage.length} জন
              </span>
            </div>

            <div className="grid grid-cols-5 gap-3.5 items-stretch">
              {daughterLineages.map((item, idx) => {
                const daughterCountry = getCountryDisplay(item.member.currentlyLiveIn);
                return (
                  <div
                    key={item.member.id}
                    className="bg-white rounded-2xl border-2 border-[#D9CDD2] overflow-hidden flex flex-col"
                  >
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #2D0C20 0%, #4E1B3A 60%, #193A52 100%)',
                      }}
                      className="text-white p-3 text-center border-b-2 border-[#E8C99B]"
                    >
                      <span className="text-[10.5px] font-bold text-[#F5D6B3] leading-normal block mb-0.5">
                        {idx === 0 ? '১ম মেয়ে (বড় মেয়ে)' : idx === 1 ? '২য় মেয়ে (মেজো মেয়ে)' : idx === 2 ? '৩য় মেয়ে (সেজো মেয়ে)' : idx === 3 ? '৪র্থ মেয়ে' : '৫ম মেয়ে (ছোট মেয়ে)'}
                      </span>
                      <h3 style={pdfSerifFont} className="font-bold text-sm text-white mt-0.5 break-words">
                        {item.member.name}
                      </h3>
                      {item.member.currentlyLiveIn && item.member.currentlyLiveIn !== 'Bangladesh' && (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded-full mt-1 border border-emerald-400/40 leading-normal">
                          <span>{daughterCountry.flag}</span> <span>{daughterCountry.name}</span>
                        </span>
                      )}
                    </div>

                    <div className="p-3 space-y-2.5 text-xs text-slate-800 bg-[#FCFBF8] flex-1">
                      <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                        <span className="text-[10px] font-bold text-rose-800 block mb-0.5">স্বামী (Husband):</span>
                        <div className="font-bold text-[#0F223A] text-xs break-words leading-relaxed">
                          {item.spouse ? item.spouse.name : 'যোগ করা হয়নি'}
                        </div>
                        {item.spouse?.currentlyLiveIn && item.spouse?.currentlyLiveIn !== 'Bangladesh' && (
                          <span className="text-[10px] text-emerald-800 font-medium">
                            {getCountryDisplay(item.spouse.currentlyLiveIn).flag} {getCountryDisplay(item.spouse.currentlyLiveIn).name}
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="text-[10.5px] font-bold text-[#0F223A] mb-1.5 flex items-center justify-between">
                          <span>সন্তান ও বংশধর:</span>
                          <span className="text-slate-600 font-semibold">({item.children.length} জন)</span>
                        </div>

                        {item.children.length === 0 ? (
                          <p className="text-[11px] text-slate-500 italic">কোনো সন্তানের তথ্য নেই</p>
                        ) : (
                          <div className="space-y-2">
                            {item.children.map((c, cIdx) => {
                              const childCountry = getCountryDisplay(c.member.currentlyLiveIn);
                              return (
                                <div key={c.member.id} className="p-2 bg-white rounded-xl border border-slate-200">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="font-bold text-[#0F223A] text-[11.5px] leading-relaxed break-words flex-1 min-w-0">
                                      {cIdx + 1}. {c.member.name}
                                    </div>
                                    <span className="text-[9.5px] bg-[#F7EFF2] text-[#5B253A] px-1.5 py-0.5 rounded font-medium leading-normal shrink-0 whitespace-nowrap">
                                      {c.member.role || 'সন্তান'}
                                    </span>
                                  </div>

                                  {c.member.currentlyLiveIn && c.member.currentlyLiveIn !== 'Bangladesh' && (
                                    <div className="text-[9.5px] text-emerald-700 font-medium mt-0.5">
                                      {childCountry.flag} {childCountry.name}
                                    </div>
                                  )}

                                  {c.spouse && (
                                    <div className="mt-1 pl-1.5 text-[10.5px] text-slate-600 border-l-2 border-rose-300 leading-relaxed break-words">
                                      স্ত্রী/স্বামী: <strong className="text-[#0F223A]">{c.spouse.name}</strong>
                                    </div>
                                  )}

                                  {c.children.length > 0 && (
                                    <div className="mt-1 pt-1 border-t border-slate-100 pl-1.5 space-y-0.5">
                                      <span className="text-[9.5px] text-slate-500 font-semibold block">নাতি-নাতনি:</span>
                                      {c.children.map(gc => (
                                        <div key={gc.member.id} className="text-[10px] text-slate-700 pl-1 border-l border-[#0E7C86] leading-relaxed break-words">
                                          • {gc.member.name}
                                          {gc.spouse && <span className="text-slate-500"> ({gc.spouse.name})</span>}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lineage Quick Preview Strip */}
          <div
            style={{
              background: 'linear-gradient(120deg, #0C1F38 0%, #123952 55%, #0E5D68 100%)',
            }}
            className="mt-4 p-4 rounded-2xl text-white border border-[#E8C99B]/45 flex items-center justify-between gap-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E8C99B]/20 border border-[#E8C99B]/50 flex items-center justify-center">
                <Users className="w-5 h-5 text-[#E8C99B]" />
              </div>
              <div>
                <div style={pdfSerifFont} className="text-sm font-bold text-[#FCECC8]">
                  পরবর্তী পৃষ্ঠায় (পৃষ্ঠা ৩) থাকছে সম্পূর্ণ সদস্য বিন্যাস
                </div>
                <div className="text-[11px] text-[#CBE7EA] leading-relaxed">
                  অবিবাহিত সংঘ (পদ অনুযায়ী তালিকা), আমাদের বংশ, ফুফুদের বংশ, ছেলেদের বউ, মেয়েদের জামাই, নাতি/নাত্নির সঙ্গী, শিশু ও প্রবাসী দেশভিত্তিক তালিকা সহ মোট ১৭টি ক্যাটাগরি।
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 text-xs leading-normal">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 font-bold text-[#F3DFB8]">
                মোট সদস্য: {members.length} জন
              </span>
              <span className="px-3 py-1 rounded-full bg-teal-400/20 border border-teal-300/40 font-bold text-teal-100">
                অবিবাহিত সংঘ: {unmarriedMembers.length} জন
              </span>
            </div>
          </div>

          {/* Page 2 Footer */}
          <div className="mt-4 pt-3 border-t border-[#D8CEBE] text-center text-xs text-slate-600 flex justify-between items-center leading-normal">
            <span>পারিবারিক ওয়েবসাইট ও সংরক্ষণাগার (Family Room Archive)</span>
            <span style={pdfSerifFont} className="text-[#0F223A] font-bold">ঐক্য, সম্প্রীতি ও চিরন্তন ভালোবাসা</span>
            <span className="font-bold text-[#0F223A]">পৃষ্ঠা ২ এর ৩</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PAGE 3: COMPLETE সদস্য বিন্যাস (ALL 17 CATEGORIES + UNMARRIED + PROBASHI)   */}
        {/* ========================================================================= */}
        <div
          ref={page3Ref}
          style={{
            width: '1500px',
            minHeight: '1040px',
            backgroundColor: '#FAF8F4',
            color: '#0F223A',
            boxSizing: 'border-box',
            ...pdfBaseFont,
          }}
          className="p-8 rounded-2xl border-2 border-[#D4C3A3] flex flex-col justify-between"
        >
          {/* Header Banner */}
          <div
            style={{
              background: 'linear-gradient(120deg, #071526 0%, #0F2B48 45%, #0C5763 100%)',
            }}
            className="rounded-2xl p-5 mb-5 text-white border border-[#E8C99B]/60 flex items-center justify-between gap-6"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8C99B]/20 border border-[#E8C99B]/50 text-[#FCECC8] text-[11px] font-bold leading-normal mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E8C99B] shrink-0" />
                <span>সম্পূর্ণ সদস্য বিন্যাস ও পারিবারিক পরিসংখ্যান (ALL 17 CATEGORIES)</span>
              </div>
              <h1 style={pdfSerifFont} className="text-2xl font-bold text-white">
                হাজী মোঃ সামছুজ্জোহা ও কুতুরের নেসা পরিবার — সদস্য বিন্যাস রিপোর্ট
              </h1>
              <p className="text-xs text-[#CBE7EA] leading-relaxed mt-0.5">
                অবিবাহিত সংঘ, বংশগত বিভাজন, বৈবাহিক সম্পর্ক, প্রজন্ম, লিঙ্গ ও প্রবাস অবস্থানের সম্পূর্ণ পরিসংখ্যান
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="px-4 py-2 rounded-xl bg-white/10 border border-[#E8C99B]/45 text-center">
                <div className="text-[10.5px] text-[#E8C99B] font-bold leading-normal">মোট সদস্য</div>
                <div style={{ fontVariantNumeric: 'tabular-nums' }} className="text-2xl font-bold text-white leading-normal">{members.length}</div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-teal-500/20 border border-teal-300/45 text-center">
                <div className="text-[10.5px] text-teal-200 font-bold leading-normal">দেশে আছেন</div>
                <div style={{ fontVariantNumeric: 'tabular-nums' }} className="text-2xl font-bold text-white leading-normal">{deshiMembers.length}</div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-300/45 text-center">
                <div className="text-[10.5px] text-emerald-200 font-bold leading-normal">প্রবাসী</div>
                <div style={{ fontVariantNumeric: 'tabular-nums' }} className="text-2xl font-bold text-white leading-normal">{probashiMembers.length}</div>
              </div>
            </div>
          </div>

          {/* All 17 Categories Grid */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-3 pb-1.5 border-b-2 border-[#0E7C86]/30">
              <h2 style={pdfSerifFont} className="text-base font-bold text-[#0F223A] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#0E7C86] shrink-0" />
                <span>সদস্য বিন্যাসের সকল ১৭টি বিভাগ</span>
              </h2>
              <span className="text-[11px] text-slate-600 font-medium leading-normal">
                প্রতিটি পরিসংখ্যান ওয়েবসাইটের লাইভ ডেটার সাথে সমন্বিত
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2.5">
              {distributionStats.map((stat, idx) => (
                <div
                  key={stat.label}
                  style={{
                    backgroundColor: stat.bg,
                    color: stat.text,
                    borderColor: stat.accent,
                  }}
                  className={`p-3 rounded-xl border-2 flex flex-col justify-between ${
                    idx === 0 ? 'col-span-2' : 'col-span-1'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      style={{ color: stat.text === '#FFFFFF' ? stat.accent : '#0F223A' }}
                      className="text-[11px] font-bold leading-normal"
                    >
                      {stat.label}
                    </span>
                    <span
                      style={{
                        backgroundColor: stat.text === '#FFFFFF' ? 'rgba(255,255,255,0.14)' : 'rgba(15,34,58,0.08)',
                        color: stat.text === '#FFFFFF' ? '#FFFFFF' : '#0F223A',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 leading-normal"
                    >
                      {stat.share}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span style={{ fontVariantNumeric: 'tabular-nums' }} className="text-2xl font-bold leading-normal">
                      {stat.value}
                      <span className="text-[11px] font-semibold opacity-75 ml-1">জন</span>
                    </span>
                  </div>
                  <div className="text-[10px] opacity-80 mt-1 leading-normal">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Executive 2-Column Panels: Unmarried Club + Probashi Country List & Lineage Bar */}
          <div className="grid grid-cols-12 gap-4 flex-1">
            {/* Left Panel: অবিবাহিত সংঘ (পদ অনুযায়ী তালিকা) */}
            <div className="col-span-7 bg-white rounded-2xl border-2 border-[#0E7C86]/35 overflow-hidden flex flex-col">
              <div
                style={{
                  background: 'linear-gradient(120deg, #0B253A 0%, #0E5D68 100%)',
                }}
                className="px-4 py-2.5 text-white flex items-center justify-between border-b-2 border-[#E8C99B]"
              >
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#E8C99B] shrink-0" />
                  <span style={pdfSerifFont} className="font-bold text-sm text-[#FFF7EA]">
                    অবিবাহিত সংঘ — পদ অনুযায়ী তালিকা
                  </span>
                </div>
                <span className="text-[10px] font-bold bg-[#E8C99B]/20 text-[#FCECC8] px-2.5 py-1 rounded-full border border-[#E8C99B]/40 leading-normal">
                  মোট {unmarriedMembers.length} জন
                </span>
              </div>

              <div className="p-3.5 flex-1">
                {visibleUnmarried.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-4 text-center">কোনো অবিবাহিত সদস্যের তথ্য পাওয়া যায়নি।</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {visibleUnmarried.map((entry, idx) => {
                      const isPresident = entry.rank === 1;
                      const isCommittee = entry.rank < 99;
                      return (
                        <div
                          key={entry.member.id}
                          style={
                            isPresident
                              ? { backgroundColor: '#FFF7E4', borderColor: '#C88A5B' }
                              : isCommittee
                              ? { backgroundColor: '#EEF8F8', borderColor: '#0E7C86' }
                              : { backgroundColor: '#F8FAFC', borderColor: '#CBD5E1' }
                          }
                          className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${
                            isPresident ? 'col-span-2 border-2' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              style={{
                                backgroundColor: isPresident ? '#0F223A' : isCommittee ? '#0E7C86' : '#CBD5E1',
                                color: isPresident ? '#E8C99B' : isCommittee ? '#FFFFFF' : '#0F223A',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                              className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 leading-none"
                            >
                              {idx + 1}
                            </span>
                            <span className="font-bold text-[#0F223A] text-[11.5px] leading-normal break-words">
                              {entry.member.name}
                            </span>
                          </div>
                          <span
                            style={{
                              backgroundColor: isPresident ? '#0F223A' : isCommittee ? '#D8F1F2' : '#E2E8F0',
                              color: isPresident ? '#FCECC8' : isCommittee ? '#0B4B53' : '#334155',
                            }}
                            className={`text-[9.5px] font-bold px-2 py-1 rounded-full shrink-0 leading-normal text-right ${
                              isPresident ? 'whitespace-nowrap' : 'max-w-[52%]'
                            }`}
                          >
                            {isPresident ? `👑 ${entry.effectiveRole}` : entry.effectiveRole}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {hiddenUnmarriedCount > 0 && (
                  <p className="text-[10px] text-slate-500 text-center mt-2">
                    + আরও {hiddenUnmarriedCount} জন সদস্য ওয়েবসাইটের “অবিবাহিত সংঘ” তালিকায় সংরক্ষিত আছেন।
                  </p>
                )}
              </div>
            </div>

            {/* Right Panel: Lineage Comparison + Probashi Country List */}
            <div className="col-span-5 flex flex-col gap-3">
              {/* Lineage Comparison Card */}
              <div className="bg-white rounded-2xl border-2 border-[#D4C3A3] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div style={pdfSerifFont} className="flex items-center gap-1.5 text-xs font-bold text-[#0F223A]">
                    <Shield className="w-4 h-4 text-[#C88A5B] shrink-0" />
                    <span>বংশগত তুলনা (আমাদের বংশ বনাম ফুফুদের বংশ)</span>
                  </div>
                </div>
                <div className="w-full h-5 rounded-full overflow-hidden flex border border-slate-200 mb-2">
                  <div
                    style={{ width: `${ourLineageShare}%`, backgroundColor: '#0F2B48', fontVariantNumeric: 'tabular-nums' }}
                    className="h-full flex items-center justify-center text-[10px] font-bold text-[#FCECC8]"
                  >
                    {ourLineageShare}%
                  </div>
                  <div
                    style={{ width: `${auntsLineageShare}%`, backgroundColor: '#9C4B6D', fontVariantNumeric: 'tabular-nums' }}
                    className="h-full flex items-center justify-center text-[10px] font-bold text-white"
                  >
                    {auntsLineageShare}%
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold leading-normal">
                  <span className="text-[#0F2B48]">● আমাদের বংশ: {ourLineage.length} জন</span>
                  <span className="text-[#8B3357]">● ফুফুদের বংশ: {auntsLineage.length} জন</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-slate-100 text-[10px] text-slate-700 leading-normal">
                  <div className="flex items-center gap-1.5 bg-[#F4F8FA] px-2 py-1.5 rounded-lg">
                    <Baby className="w-3.5 h-3.5 text-[#0E7C86] shrink-0" />
                    <span>শিশু (৮ বছরের কম): <strong>{childrenMembers.length} জন</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#F4F8FA] px-2 py-1.5 rounded-lg">
                    <MapPin className="w-3.5 h-3.5 text-[#C88A5B] shrink-0" />
                    <span>দেশে অবস্থানরত: <strong>{deshiMembers.length} জন</strong></span>
                  </div>
                </div>
              </div>

              {/* Probashi Breakdown Card */}
              <div className="bg-white rounded-2xl border-2 border-emerald-200 overflow-hidden flex-1 flex flex-col">
                <div
                  style={{ background: 'linear-gradient(120deg, #064E3B 0%, #0E7C86 100%)' }}
                  className="px-4 py-2 text-white flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-200 shrink-0" />
                    <span style={pdfSerifFont} className="font-bold text-xs">প্রবাসী সদস্যদের দেশভিত্তিক সংক্ষেপণ</span>
                  </div>
                  <span className="text-[10px] font-bold bg-white/15 px-2 py-0.5 rounded-full leading-normal">
                    {probashiMembers.length} জন
                  </span>
                </div>

                <div className="p-3 space-y-1.5 flex-1">
                  {probashiByCountry.length === 0 ? (
                    <p className="text-xs text-slate-400 italic text-center py-6 leading-normal">
                      বর্তমানে কোনো প্রবাসী সদস্যের তথ্য নথিভুক্ত নেই।
                    </p>
                  ) : (
                    probashiByCountry.slice(0, 8).map(group => (
                      <div
                        key={group.name}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F0FDF7] border border-emerald-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#064E3B] leading-normal break-words">
                            {group.flag} {group.name}
                          </div>
                          <div className="text-[10px] text-slate-600 leading-relaxed break-words">
                            {group.members.map(m => m.name).join(', ')}
                          </div>
                        </div>
                        <span
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                          className="text-[10px] font-bold bg-emerald-700 text-white px-2 py-1 rounded-full shrink-0 leading-normal"
                        >
                          {group.members.length} জন
                        </span>
                      </div>
                    ))
                  )}
                  {probashiByCountry.length > 8 && (
                    <p className="text-[9.5px] text-slate-500 text-center leading-normal">
                      + আরও {probashiByCountry.length - 8}টি দেশে পরিবারের সদস্যরা অবস্থান করছেন।
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Page 3 Footer */}
          <div className="mt-4 pt-3 border-t border-[#D8CEBE] text-center text-xs text-slate-600 flex justify-between items-center leading-normal">
            <span>পারিবারিক ওয়েবসাইট ও সংরক্ষণাগার • ডাউনলোড তারিখ: {downloadDateText}</span>
            <span style={pdfSerifFont} className="text-[#0F223A] font-bold">সকল ১৭টি সদস্য বিন্যাস বিভাগ অন্তর্ভুক্ত</span>
            <span className="font-bold text-[#0F223A]">পৃষ্ঠা ৩ এর ৩</span>
          </div>
        </div>
        </div>
      </div>
    );
  }
);

FamilyTreePdfDownloader.displayName = 'FamilyTreePdfDownloader';
