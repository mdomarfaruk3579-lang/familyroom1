import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Save,
  Download,
  Eye,
  X,
  Type,
  Shapes,
  Image as ImageIcon,
  Palette,
  Layers,
  LayoutTemplate,
  Plus,
  Copy,
  Trash2,
  Lock,
  Unlock,
  EyeOff,
  ArrowUp,
  ArrowDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Grid3X3,
  ZoomIn,
  ZoomOut,
  Check,
} from 'lucide-react';
import { CARD_SIZE_PRESETS } from '../constants/categories';
import { STARTER_TEMPLATES } from '../constants/templates';
import {
  BENGALI_FONTS,
  ENGLISH_FONTS,
  STUDIO_SHAPES,
  STUDIO_TEXTURES,
  StudioShapeOption,
  loadStudioFonts,
} from '../constants/studioAssets';
import { buildCardDataFromTemplate } from '../services/invitationStore';
import {
  CardDesignData,
  CardElement,
  CardShapeKind,
  CardSizePresetId,
  InvitationProject,
  StudioLanguage,
} from '../types';
import { CardElementSvg } from './CardElementSvg';
import { isDarkHex } from '../utils/colorContrast';

interface CardDesignerViewProps {
  lang: StudioLanguage;
  project: InvitationProject;
  onSave: (project: InvitationProject) => void;
  onBack: () => void;
  onNotify: (message: string) => void;
  defaultExportFormat?: 'png' | 'jpg' | 'pdf';
  defaultExportScale?: 2 | 3;
}

type LeftTool = 'templates' | 'text' | 'shapes' | 'background' | 'layers';

const BG_SWATCHES = [
  '#FFFFFF', '#FBF7F0', '#F5EFE6', '#F4F1EC', '#FEF3C7', '#ECFDF5',
  '#F0F9FF', '#FDF2F8', '#0F172A', '#0B3A3D', '#1E3A5F', '#7C1D24',
  '#2D1B2E', '#1F2937',
];

const BG_GRADIENTS = [
  { label: 'Ivory Glow', css: 'linear-gradient(155deg, #FFFDF9 0%, #F2E8D5 100%)' },
  { label: 'Royal Teal', css: 'linear-gradient(150deg, #0B3A3D 0%, #0F172A 100%)' },
  { label: 'Rose Silk', css: 'linear-gradient(155deg, #FFF1F2 0%, #FCE7F3 100%)' },
  { label: 'Crimson Gold', css: 'linear-gradient(155deg, #881337 0%, #4C0519 100%)' },
  { label: 'Sage Mist', css: 'linear-gradient(155deg, #F0FDF4 0%, #DCFCE7 100%)' },
  { label: 'Slate Dusk', css: 'linear-gradient(155deg, #1E293B 0%, #0F172A 100%)' },
  { label: 'Sunset Peach', css: 'linear-gradient(155deg, #FFEDD5 0%, #FECDD3 100%)' },
  { label: 'Midnight Plum', css: 'linear-gradient(155deg, #3B0764 0%, #0F172A 100%)' },
];

const TEXT_SHADOW_PRESETS = [
  { labelBn: 'নেই', labelEn: 'None', value: 'none' },
  { labelBn: 'সফট', labelEn: 'Soft', value: '0 2px 8px rgba(15,23,42,0.28)' },
  { labelBn: 'গোল্ড গ্লো', labelEn: 'Gold', value: '0 2px 12px rgba(212,175,55,0.55)' },
  { labelBn: 'শার্প', labelEn: 'Deep', value: '0 4px 14px rgba(0,0,0,0.55)' },
];

function makeElementId(): string {
  return `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const CardDesignerView: React.FC<CardDesignerViewProps> = ({
  lang,
  project,
  onSave,
  onBack,
  onNotify,
  defaultExportFormat = 'png',
  defaultExportScale = 3,
}) => {
  const isBn = lang === 'bn';
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  const initialCard: CardDesignData = project.cardData || {
    backgroundColor: '#FBF7F0',
    elements: [],
  };

  const [title, setTitle] = useState(project.title);
  const [sizePreset, setSizePreset] = useState<CardSizePresetId>(project.sizePreset || '5x7');
  const [cardData, setCardData] = useState<CardDesignData>(initialCard);
  const [history, setHistory] = useState<CardDesignData[]>([initialCard]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [leftTool, setLeftTool] = useState<LeftTool>('text');
  const [shapeFilter, setShapeFilter] = useState<'all' | StudioShapeOption['category']>('all');
  const [fontTab, setFontTab] = useState<'bn' | 'en'>(isBn ? 'bn' : 'en');
  const [selectedId, setSelectedId] = useState<string | null>(initialCard.elements[2]?.id || initialCard.elements[0]?.id || null);
  const [zoom, setZoom] = useState(typeof window !== 'undefined' && window.innerWidth < 640 ? 0.72 : 0.95);
  const [showGrid, setShowGrid] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  React.useEffect(() => {
    loadStudioFonts();
  }, []);

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    rectW: number;
    rectH: number;
  } | null>(null);

  React.useEffect(() => {
    const nextCard = project.cardData || { backgroundColor: '#FBF7F0', elements: [] };
    setTitle(project.title);
    setSizePreset(project.sizePreset || '5x7');
    setCardData(nextCard);
    setHistory([nextCard]);
    setHistoryIndex(0);
    setSelectedId(nextCard.elements[2]?.id || nextCard.elements[0]?.id || null);
  }, [project.id]);

  const preset = useMemo(
    () => CARD_SIZE_PRESETS.find((p) => p.id === sizePreset) || CARD_SIZE_PRESETS[0],
    [sizePreset]
  );

  const baseWidth = 420;
  const aspectHeight = Math.round(baseWidth * (preset.heightIn / preset.widthIn));

  const selectedElement = useMemo(
    () => cardData.elements.find((e) => e.id === selectedId) || null,
    [cardData.elements, selectedId]
  );

  const commitCardData = (next: CardDesignData, pushHistory = true) => {
    setCardData(next);
    if (pushHistory) {
      const sliced = history.slice(0, historyIndex + 1);
      const updated = [...sliced, next].slice(-30);
      setHistory(updated);
      setHistoryIndex(updated.length - 1);
    }
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setCardData(history[nextIdx]);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setCardData(history[nextIdx]);
  };

  const updateElement = (id: string, patch: Partial<CardElement>, pushHistory = true) => {
    const next: CardDesignData = {
      ...cardData,
      elements: cardData.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    };
    commitCardData(next, pushHistory);
  };

  const addTextElement = (variant: 'heading' | 'subtitle' | 'body' | 'date') => {
    const presets: Record<typeof variant, Partial<CardElement>> = {
      heading: {
        label: isBn ? 'শিরোনাম' : 'Heading',
        text: isBn ? 'শুভ অনুষ্ঠান' : 'Celebration Title',
        fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif",
        fontSize: 30,
        fontWeight: 700,
        y: 36,
      },
      subtitle: {
        label: isBn ? 'উপ-শিরোনাম' : 'Subtitle',
        text: isBn ? 'সাদর আমন্ত্রণ' : 'Cordially Invited',
        fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: 0.14,
        y: 26,
      },
      body: {
        label: isBn ? 'বার্তা' : 'Body Text',
        text: isBn ? 'আপনার সদয় উপস্থিতি একান্ত কাম্য' : 'Your gracious presence will make it memorable',
        fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
        fontSize: 14,
        fontWeight: 400,
        y: 62,
      },
      date: {
        label: isBn ? 'তারিখ ও স্থান' : 'Date & Venue',
        text: isBn ? '১৫ জানুয়ারি ২০২৭ · সন্ধ্যা ৭টা' : '15 January 2027 · 7:00 PM',
        fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
        fontSize: 14,
        fontWeight: 600,
        y: 74,
      },
    };
    const p = presets[variant];
    const el: CardElement = {
      id: makeElementId(),
      type: 'text',
      label: p.label || 'Text',
      x: 50,
      y: p.y ?? 50,
      width: 78,
      height: 12,
      rotation: 0,
      opacity: 1,
      text: p.text,
      fontFamily: p.fontFamily,
      fontSize: p.fontSize,
      fontWeight: p.fontWeight,
      fontStyle: 'normal',
      color: isDarkHex(cardData.backgroundColor) ? '#FAF3E7' : '#0F172A',
      textAlign: 'center',
      letterSpacing: p.letterSpacing ?? 0.01,
      lineHeight: 1.3,
    };
    commitCardData({ ...cardData, elements: [...cardData.elements, el] });
    setSelectedId(el.id);
  };

  const addShapeElement = (opt: StudioShapeOption) => {
    const isFrame = opt.category === 'frames';
    const isFilledAccent =
      opt.category === 'love' ||
      opt.category === 'celebration' ||
      ['alpona-rosette', 'crescent', 'mosque-dome', 'lotus', 'leaf-sprig', 'butterfly', 'corner-flourish', 'divider-heart'].includes(opt.kind);
    const el: CardElement = {
      id: makeElementId(),
      type: 'shape',
      label: isBn ? opt.labelBn : opt.labelEn,
      shapeKind: opt.kind,
      x: 50,
      y: isFrame ? 50 : opt.category === 'dividers' ? 58 : 26,
      width: opt.defaultW,
      height: opt.defaultH,
      rotation: 0,
      opacity: isFrame ? 0.78 : 0.94,
      strokeColor: isDarkHex(cardData.backgroundColor) ? '#E8C99B' : '#0F766E',
      fillColor: isFilledAccent && opt.kind !== 'heart-outline' && opt.kind !== 'ring-pair' && opt.kind !== 'infinity-love'
        ? (opt.category === 'love' ? '#C23C5E' : '#C59A45')
        : 'none',
      strokeWidth: 2,
    };
    const nextElements = isFrame ? [el, ...cardData.elements] : [...cardData.elements, el];
    commitCardData({ ...cardData, elements: nextElements });
    setSelectedId(el.id);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, asBackground = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onNotify(isBn ? 'ছবির আকার ৪ MB-এর কম হতে হবে।' : 'Image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      if (asBackground) {
        commitCardData({ ...cardData, backgroundImageUrl: dataUrl });
      } else {
        const el: CardElement = {
          id: makeElementId(),
          type: 'image',
          label: isBn ? 'ছবি' : 'Photo',
          x: 50,
          y: 28,
          width: 34,
          height: 24,
          rotation: 0,
          opacity: 1,
          imageUrl: dataUrl,
          borderRadius: 12,
        };
        commitCardData({ ...cardData, elements: [...cardData.elements, el] });
        setSelectedId(el.id);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDuplicate = (id: string) => {
    const target = cardData.elements.find((e) => e.id === id);
    if (!target) return;
    const clone: CardElement = {
      ...target,
      id: makeElementId(),
      x: Math.min(92, target.x + 4),
      y: Math.min(92, target.y + 4),
      label: `${target.label} Copy`,
    };
    commitCardData({ ...cardData, elements: [...cardData.elements, clone] });
    setSelectedId(clone.id);
  };

  const handleDelete = (id: string) => {
    commitCardData({
      ...cardData,
      elements: cardData.elements.filter((e) => e.id !== id),
    });
    if (selectedId === id) setSelectedId(null);
  };

  const handleLayerMove = (id: string, dir: 'up' | 'down') => {
    const idx = cardData.elements.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= cardData.elements.length) return;
    const copy = [...cardData.elements];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    commitCardData({ ...cardData, elements: copy });
  };

  const handlePointerDown = (e: React.PointerEvent, el: CardElement) => {
    if (el.locked || !canvasRef.current) return;
    e.stopPropagation();
    setSelectedId(el.id);
    const rect = canvasRef.current.getBoundingClientRect();
    dragRef.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      rectW: rect.width,
      rectH: rect.height,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dxPct = ((e.clientX - d.startX) / d.rectW) * 100;
    const dyPct = ((e.clientY - d.startY) / d.rectH) * 100;
    const rawX = Math.max(4, Math.min(96, d.origX + dxPct));
    const rawY = Math.max(4, Math.min(96, d.origY + dyPct));
    const snappedX = Math.abs(rawX - 50) < 1.8 ? 50 : rawX;
    const snappedY = Math.abs(rawY - 50) < 1.8 ? 50 : rawY;
    updateElement(d.id, { x: Math.round(snappedX * 10) / 10, y: Math.round(snappedY * 10) / 10 }, false);
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    commitCardData(cardData, true);
  };

  const handleSave = () => {
    onSave({
      ...project,
      title: title.trim() || (isBn ? 'নতুন আমন্ত্রণ কার্ড' : 'Untitled Card'),
      sizePreset,
      cardData,
      updatedAt: new Date().toISOString(),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
    onNotify(isBn ? 'কার্ডটি সংরক্ষিত হয়েছে।' : 'Card saved.');
  };

  const handleExport = async (format: 'png' | 'jpg' | 'pdf') => {
    if (!canvasRef.current) return;
    setShowExportMenu(false);
    setIsExporting(true);
    const prevSelected = selectedId;
    setSelectedId(null);
    await new Promise((r) => setTimeout(r, 80));

    try {
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        try {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch {}
      }
      const node = canvasRef.current;
      if (!node) return;

      const { toPng, toJpeg } = await import('html-to-image');
      const renderImage = async (kind: 'png' | 'jpeg') => {
        const bgFallback = cardData.backgroundColor || '#FFFFFF';
        const baseOpts = {
          pixelRatio: defaultExportScale,
          cacheBust: true,
          ...(kind === 'jpeg' ? { quality: 0.95, backgroundColor: bgFallback } : {}),
        };
        try {
          return kind === 'jpeg' ? await toJpeg(node, baseOpts) : await toPng(node, baseOpts);
        } catch {
          // Retry with skipFonts for production/Vercel when cross-origin font stylesheets block CSS rule reading
          const safeOpts = {
            pixelRatio: Math.min(defaultExportScale, 2),
            skipFonts: true,
            ...(kind === 'jpeg' ? { quality: 0.95, backgroundColor: bgFallback } : {}),
          };
          return kind === 'jpeg' ? await toJpeg(node, safeOpts) : await toPng(node, safeOpts);
        }
      };

      const safeName = (title.trim() || 'family-room-card').replace(/[^\w\u0980-\u09FF-]+/g, '_');
      if (format === 'png') {
        const dataUrl = await renderImage('png');
        const link = document.createElement('a');
        link.download = `${safeName}.png`;
        link.href = dataUrl;
        link.click();
      } else if (format === 'jpg') {
        const dataUrl = await renderImage('jpeg');
        const link = document.createElement('a');
        link.download = `${safeName}.jpg`;
        link.href = dataUrl;
        link.click();
      } else {
        const [{ jsPDF }, dataUrl] = await Promise.all([
          import('jspdf'),
          renderImage('png'),
        ]);
        const pdf = new jsPDF({
          orientation: preset.widthIn > preset.heightIn ? 'landscape' : 'portrait',
          unit: 'in',
          format: [preset.widthIn, preset.heightIn],
        });
        pdf.addImage(dataUrl, 'PNG', 0, 0, preset.widthIn, preset.heightIn);
        pdf.save(`${safeName}.pdf`);
      }
      onNotify(isBn ? `${format.toUpperCase()} ফাইল ডাউনলোড হয়েছে।` : `Exported ${format.toUpperCase()}.`);
    } catch {
      onNotify(isBn ? 'এক্সপোর্ট করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।' : 'Export failed. Please try again.');
    } finally {
      setSelectedId(prevSelected);
      setIsExporting(false);
    }
  };

  const renderCanvasContent = (interactive: boolean) => (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        backgroundColor: cardData.backgroundColor,
        backgroundImage: cardData.backgroundImageUrl
          ? `url(${cardData.backgroundImageUrl})`
          : cardData.backgroundGradient || undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      onClick={() => interactive && setSelectedId(null)}
    >
      {interactive && showGrid && (
        <div
          className="absolute inset-0 pointer-events-none z-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(15,118,110,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,118,110,0.45) 1px, transparent 1px)',
            backgroundSize: '10% 10%',
          }}
        />
      )}

      {cardData.elements.map((el, idx) => {
        if (el.hidden) return null;
        const isSelected = interactive && selectedId === el.id;
        return (
          <div
            key={el.id}
            onPointerDown={interactive ? (e) => handlePointerDown(e, el) : undefined}
            onPointerMove={interactive ? handlePointerMove : undefined}
            onPointerUp={interactive ? handlePointerUp : undefined}
            onClick={(e) => interactive && e.stopPropagation()}
            style={{
              position: 'absolute',
              left: `${el.x}%`,
              top: `${el.y}%`,
              width: `${el.width}%`,
              height: el.type === 'text' ? 'auto' : `${el.height}%`,
              transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
              opacity: el.opacity,
              zIndex: idx + 1,
              cursor: interactive && !el.locked ? 'move' : 'default',
            }}
            className={`touch-none ${isSelected ? 'ring-1 ring-[#0F766E] ring-offset-2 ring-offset-transparent' : ''}`}
          >
            {el.type === 'text' && (
              <div
                style={{
                  fontFamily: el.fontFamily,
                  fontSize: `${el.fontSize || 16}px`,
                  fontWeight: el.fontWeight || 400,
                  fontStyle: el.fontStyle || 'normal',
                  color: el.color || '#0F172A',
                  textAlign: el.textAlign || 'center',
                  letterSpacing: `${el.letterSpacing || 0}em`,
                  lineHeight: el.lineHeight || 1.35,
                  textShadow: el.textShadow && el.textShadow !== 'none' ? el.textShadow : undefined,
                  backgroundColor: el.textBgColor && el.textBgColor !== 'none' ? el.textBgColor : undefined,
                  padding: el.textPadding ? `${el.textPadding}px ${el.textPadding * 1.6}px` : undefined,
                  borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {el.text}
              </div>
            )}

            {el.type === 'shape' && el.shapeKind && (
              <CardElementSvg
                kind={el.shapeKind}
                strokeColor={el.strokeColor}
                fillColor={el.fillColor}
                strokeWidth={el.strokeWidth}
              />
            )}

            {el.type === 'image' && el.imageUrl && (
              <img
                src={el.imageUrl}
                alt={el.label}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
                style={{ borderRadius: `${el.borderRadius || 0}px` }}
              />
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col bg-[#F1F3F5]">
      {/* Top Editor Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isBn ? 'ফিরে যান' : 'Back'}</span>
          </button>
          <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-36 sm:w-56 px-2.5 py-1 rounded-md border border-transparent hover:border-slate-200 focus:border-[#0F766E] focus:outline-none text-xs sm:text-sm font-semibold text-slate-900 bg-transparent truncate"
            placeholder={isBn ? 'কার্ডের নাম' : 'Card title'}
          />
          <select
            value={sizePreset}
            onChange={(e) => setSizePreset(e.target.value as CardSizePresetId)}
            className="hidden md:block px-2 py-1 rounded-md border border-slate-200 text-xs text-slate-700 bg-slate-50"
          >
            {CARD_SIZE_PRESETS.filter((p) => p.id !== 'custom').map((p) => (
              <option key={p.id} value={p.id}>
                {isBn ? p.labelBn : p.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            title="Undo"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            title="Redo"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            title="Grid"
            className={`p-1.5 rounded-lg cursor-pointer ${showGrid ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <div className="hidden sm:flex items-center gap-1 border border-slate-200 rounded-lg px-1.5 py-0.5 bg-slate-50">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.1).toFixed(2)))} className="p-1 text-slate-600 cursor-pointer">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-slate-700 w-9 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))} className="p-1 text-slate-600 cursor-pointer">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isBn ? 'প্রিভিউ' : 'Preview'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            {savedFlag ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedFlag ? (isBn ? 'সংরক্ষিত' : 'Saved') : (isBn ? 'সেভ' : 'Save')}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setShowExportMenu((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? '...' : isBn ? 'ডাউনলোড' : 'Export'}</span>
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40 text-xs">
                {(['png', 'jpg', 'pdf'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleExport(fmt)}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between text-slate-800 font-medium cursor-pointer"
                  >
                    <span>{fmt === 'pdf' ? (isBn ? 'প্রিন্ট-রেডি PDF' : 'Print-Ready PDF') : `${fmt.toUpperCase()} (${defaultExportScale}x HD)`}</span>
                    {defaultExportFormat === fmt && <span className="text-[10px] text-[#0F766E]">Default</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3-Column Editor Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 lg:min-h-[72vh]">
        {/* Left Tool Panel */}
        <div className="lg:col-span-3 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
          <div className="grid grid-cols-5 border-b border-slate-200">
            {([
              { id: 'text', icon: Type, bn: 'টেক্সট', en: 'Text' },
              { id: 'shapes', icon: Shapes, bn: 'শেপ', en: 'Shapes' },
              { id: 'background', icon: Palette, bn: 'ব্যাক', en: 'BG' },
              { id: 'templates', icon: LayoutTemplate, bn: 'টেম.', en: 'Tpl' },
              { id: 'layers', icon: Layers, bn: 'লেয়ার', en: 'Layers' },
            ] as const).map((t) => {
              const Icon = t.icon;
              const active = leftTool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTool(t.id)}
                  className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-medium border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F766E] text-[#0F766E] bg-slate-50'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{isBn ? t.bn : t.en}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-3 lg:overflow-y-auto lg:max-h-[72vh] studio-scroll">
            {leftTool === 'text' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  {isBn ? 'টেক্সট বা ছবি যোগ করুন' : 'Add Text or Photo'}
                </p>
                {([
                  { id: 'heading', bn: 'বড় শিরোনাম যোগ করুন', en: 'Add Heading', size: 'text-base font-bold' },
                  { id: 'subtitle', bn: 'উপ-শিরোনাম যোগ করুন', en: 'Add Subtitle', size: 'text-xs font-semibold tracking-wider' },
                  { id: 'body', bn: 'বার্তা / অনুচ্ছেদ', en: 'Add Body Text', size: 'text-xs' },
                  { id: 'date', bn: 'তারিখ ও সময়', en: 'Add Date & Venue', size: 'text-xs font-medium' },
                ] as const).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addTextElement(item.id)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#0F766E] bg-slate-50 hover:bg-white text-left text-slate-900 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className={item.size}>{isBn ? item.bn : item.en}</span>
                    <Plus className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                ))}

                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 hover:border-[#0F766E] text-xs font-medium text-slate-700 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-[#0F766E]" />
                    <span>{isBn ? 'ছবি আপলোড করুন' : 'Upload Image'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, false)}
                  />
                </div>
              </div>
            )}

            {leftTool === 'shapes' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1">
                  {([
                    { id: 'all', bn: `সব (${STUDIO_SHAPES.length})`, en: `All (${STUDIO_SHAPES.length})` },
                    { id: 'love', bn: 'লাভ', en: 'Love' },
                    { id: 'frames', bn: 'ফ্রেম', en: 'Frames' },
                    { id: 'cultural', bn: 'ফ্লোরাল', en: 'Floral' },
                    { id: 'celebration', bn: 'উৎসব', en: 'Festive' },
                    { id: 'dividers', bn: 'লাইন', en: 'Lines' },
                  ] as const).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setShapeFilter(cat.id)}
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                        shapeFilter === cat.id
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {isBn ? cat.bn : cat.en}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5 max-h-[52vh] overflow-y-auto studio-scroll pr-0.5">
                  {STUDIO_SHAPES.filter((s) => shapeFilter === 'all' || s.category === shapeFilter).map((s) => (
                    <button
                      key={s.kind}
                      type="button"
                      onClick={() => addShapeElement(s)}
                      className="p-2 rounded-lg border border-slate-200 hover:border-[#0F766E] bg-slate-50 hover:bg-white flex flex-col items-center gap-1 cursor-pointer transition-colors"
                    >
                      <div className="w-8 h-8">
                        <CardElementSvg
                          kind={s.kind}
                          strokeColor={s.category === 'love' ? '#B8335B' : '#0F766E'}
                          fillColor={s.category === 'frames' ? 'none' : s.category === 'love' ? '#F3CCD8' : '#E2E8F0'}
                          strokeWidth={2}
                        />
                      </div>
                      <span className="text-[9.5px] font-medium text-slate-700 truncate w-full text-center">
                        {isBn ? s.labelBn : s.labelEn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTool === 'background' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-2">
                    {isBn ? 'সলিড রঙ' : 'Solid Color'}
                  </label>
                  <div className="grid grid-cols-7 gap-2">
                    {BG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => commitCardData({ ...cardData, backgroundColor: hex, backgroundGradient: undefined, backgroundImageUrl: undefined })}
                        className={`w-7 h-7 rounded-md border cursor-pointer ${
                          cardData.backgroundColor === hex && !cardData.backgroundGradient
                            ? 'ring-2 ring-[#0F766E] border-white'
                            : 'border-slate-200'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={cardData.backgroundColor}
                      onChange={(e) => commitCardData({ ...cardData, backgroundColor: e.target.value, backgroundGradient: undefined, backgroundImageUrl: undefined })}
                      className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-600">{cardData.backgroundColor}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-2">
                    {isBn ? 'লাক্সারি টেক্সচার (১৬)' : 'Luxury Textures (16)'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STUDIO_TEXTURES.map((tex) => (
                      <button
                        key={tex.id}
                        type="button"
                        onClick={() =>
                          commitCardData({
                            ...cardData,
                            backgroundColor: tex.baseColor,
                            backgroundGradient: tex.cssBackground,
                            backgroundImageUrl: undefined,
                          })
                        }
                        className="h-11 rounded-lg border border-slate-200 hover:border-[#0F766E] overflow-hidden flex items-end p-1 cursor-pointer transition-colors"
                        style={{ backgroundColor: tex.baseColor, backgroundImage: tex.cssBackground }}
                      >
                        <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-black/55 text-white truncate max-w-full">
                          {isBn ? tex.labelBn : tex.labelEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-2">
                    {isBn ? 'গ্রেডিয়েন্ট থিম' : 'Gradient Presets'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BG_GRADIENTS.map((g) => (
                      <button
                        key={g.label}
                        type="button"
                        onClick={() => commitCardData({ ...cardData, backgroundGradient: g.css, backgroundImageUrl: undefined })}
                        className="h-10 rounded-lg border border-slate-200 overflow-hidden flex items-end p-1 cursor-pointer"
                        style={{ backgroundImage: g.css }}
                      >
                        <span className="text-[9.5px] font-medium px-1.5 py-0.5 rounded bg-black/45 text-white">
                          {g.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => bgFileInputRef.current?.click()}
                    className="w-full px-3 py-2 rounded-lg border border-dashed border-slate-300 hover:border-[#0F766E] text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    {isBn ? 'ব্যাকগ্রাউন্ড ছবি দিন' : 'Upload Background Image'}
                  </button>
                  <input
                    ref={bgFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, true)}
                  />
                  {cardData.backgroundImageUrl && (
                    <button
                      type="button"
                      onClick={() => commitCardData({ ...cardData, backgroundImageUrl: undefined })}
                      className="mt-1.5 text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      {isBn ? 'ছবি সরান' : 'Remove image'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {leftTool === 'templates' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  {isBn ? 'দ্রুত টেমপ্লেট বদলান' : 'Swap Starter Layout'}
                </p>
                {STARTER_TEMPLATES.slice(0, 12).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      const nextData = buildCardDataFromTemplate(tpl, lang);
                      commitCardData(nextData);
                      setTitle(isBn ? tpl.titleBn : tpl.titleEn);
                      setSelectedId(nextData.elements[2]?.id || nextData.elements[0]?.id || null);
                    }}
                    className="w-full p-2.5 rounded-lg border border-slate-200 hover:border-[#0F766E] flex items-center gap-3 text-left cursor-pointer"
                  >
                    <span
                      className="w-8 h-10 rounded shrink-0 border border-slate-200"
                      style={{ backgroundColor: tpl.previewBg }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {isBn ? tpl.titleBn : tpl.titleEn}
                      </p>
                      <p className="text-[11px] text-slate-500">{tpl.sizeLabel}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {leftTool === 'layers' && (
              <div className="space-y-1.5">
                {[...cardData.elements].reverse().map((el) => {
                  const active = selectedId === el.id;
                  return (
                    <div
                      key={el.id}
                      onClick={() => setSelectedId(el.id)}
                      className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs cursor-pointer ${
                        active ? 'border-[#0F766E] bg-teal-50/50' : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate font-medium text-slate-800">
                        {el.type === 'text' ? (el.text?.slice(0, 18) || el.label) : el.label}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); updateElement(el.id, { hidden: !el.hidden }); }}
                          className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
                        >
                          {el.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); updateElement(el.id, { locked: !el.locked }); }}
                          className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
                        >
                          {el.locked ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDelete(el.id); }}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center Editable Stage */}
        <div className="lg:col-span-6 p-4 sm:p-8 flex items-center justify-center overflow-auto bg-[#ECEFF2]">
          <div
            style={{
              width: `${baseWidth}px`,
              height: `${aspectHeight}px`,
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="shrink-0 shadow-[0_20px_50px_rgba(15,23,42,0.16)] bg-white"
          >
            <div ref={canvasRef} className="w-full h-full">
              {renderCanvasContent(true)}
            </div>
          </div>
        </div>

        {/* Right Properties Inspector */}
        <div className="lg:col-span-3 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-4 lg:overflow-y-auto lg:max-h-[76vh] studio-scroll">
          {!selectedElement ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8">
              <Layers className="w-6 h-6 text-slate-300 mb-2" />
              <p className="text-xs font-medium text-slate-600">
                {isBn ? 'এডিট করতে ক্যানভাসের যেকোনো অংশে ক্লিক করুন' : 'Select an element on the canvas to edit properties'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {selectedElement.label}
                </span>
                <div className="flex items-center gap-0.5">
                  <button type="button" onClick={() => handleLayerMove(selectedElement.id, 'up')} title="Bring Forward" className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => handleLayerMove(selectedElement.id, 'down')} title="Send Backward" className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDuplicate(selectedElement.id)} title="Duplicate" className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDelete(selectedElement.id)} title="Delete" className="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {selectedElement.type === 'text' && (
                <>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                      {isBn ? 'লেখা' : 'Content'}
                    </label>
                    <textarea
                      rows={3}
                      value={selectedElement.text || ''}
                      onChange={(e) => updateElement(selectedElement.id, { text: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-medium text-slate-500">
                        {isBn ? 'ফন্ট স্টাইল (৪৬টি)' : 'Font Library (46)'}
                      </label>
                      <div className="inline-flex bg-slate-100 rounded-md p-0.5 text-[10px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setFontTab('bn')}
                          className={`px-2 py-0.5 rounded cursor-pointer ${fontTab === 'bn' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                        >
                          বাংলা ({BENGALI_FONTS.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFontTab('en')}
                          className={`px-2 py-0.5 rounded cursor-pointer ${fontTab === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                        >
                          EN ({ENGLISH_FONTS.length})
                        </button>
                      </div>
                    </div>
                    <div className="max-h-36 overflow-y-auto studio-scroll border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                      {(fontTab === 'bn' ? BENGALI_FONTS : ENGLISH_FONTS).map((f) => {
                        const isActive =
                          selectedElement.fontFamily === f.family &&
                          (f.weight ? selectedElement.fontWeight === f.weight : true);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                fontFamily: f.family,
                                fontWeight: f.weight ?? selectedElement.fontWeight ?? 400,
                                fontStyle: f.style ?? 'normal',
                                letterSpacing: f.letterSpacing ?? selectedElement.letterSpacing ?? 0,
                              })
                            }
                            className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              isActive ? 'bg-teal-50 text-[#0F766E]' : 'hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <span
                              className="text-xs truncate"
                              style={{ fontFamily: f.family, fontWeight: f.weight || 400, fontStyle: f.style || 'normal' }}
                            >
                              {f.sample}
                            </span>
                            <span className="text-[9.5px] text-slate-400 shrink-0 truncate max-w-[92px]">
                              {f.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'সাইজ' : 'Size'} ({selectedElement.fontSize || 16}px)
                      </label>
                      <input
                        type="range"
                        min={10}
                        max={64}
                        value={selectedElement.fontSize || 16}
                        onChange={(e) => updateElement(selectedElement.id, { fontSize: Number(e.target.value) })}
                        className="w-full accent-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'ওজন' : 'Weight'}
                      </label>
                      <select
                        value={selectedElement.fontWeight || 400}
                        onChange={(e) => updateElement(selectedElement.id, { fontWeight: Number(e.target.value) })}
                        className="w-full px-2 py-1 rounded border border-slate-200 text-xs"
                      >
                        <option value={400}>Regular</option>
                        <option value={600}>SemiBold</option>
                        <option value={700}>Bold</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg">
                      {([
                        { id: 'left', icon: AlignLeft },
                        { id: 'center', icon: AlignCenter },
                        { id: 'right', icon: AlignRight },
                      ] as const).map((a) => {
                        const Icon = a.icon;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => updateElement(selectedElement.id, { textAlign: a.id })}
                            className={`p-1.5 rounded cursor-pointer ${
                              selectedElement.textAlign === a.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => updateElement(selectedElement.id, { fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic' })}
                      className={`px-2.5 py-1 rounded-lg border text-xs italic font-serif cursor-pointer ${
                        selectedElement.fontStyle === 'italic' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      I
                    </button>

                    <input
                      type="color"
                      value={selectedElement.color || '#0F172A'}
                      onChange={(e) => updateElement(selectedElement.id, { color: e.target.value })}
                      className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                    />
                  </div>

                  {/* Letter Spacing & Line Height */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10.5px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'অক্ষর ফাঁকা' : 'Spacing'} ({(selectedElement.letterSpacing ?? 0).toFixed(2)})
                      </label>
                      <input
                        type="range"
                        min={-0.05}
                        max={0.35}
                        step={0.01}
                        value={selectedElement.letterSpacing ?? 0}
                        onChange={(e) => updateElement(selectedElement.id, { letterSpacing: Number(e.target.value) })}
                        className="w-full accent-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label className="text-[10.5px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'লাইন হাইট' : 'Line Height'} ({(selectedElement.lineHeight ?? 1.35).toFixed(2)})
                      </label>
                      <input
                        type="range"
                        min={0.9}
                        max={2.2}
                        step={0.05}
                        value={selectedElement.lineHeight ?? 1.35}
                        onChange={(e) => updateElement(selectedElement.id, { lineHeight: Number(e.target.value) })}
                        className="w-full accent-[#0F766E]"
                      />
                    </div>
                  </div>

                  {/* Text Shadow Presets */}
                  <div>
                    <label className="text-[10.5px] font-medium text-slate-500 block mb-1">
                      {isBn ? 'টেক্সট শ্যাডো / গ্লো' : 'Text Shadow'}
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {TEXT_SHADOW_PRESETS.map((sp) => (
                        <button
                          key={sp.labelEn}
                          type="button"
                          onClick={() => updateElement(selectedElement.id, { textShadow: sp.value })}
                          className={`py-1 rounded-md border text-[10px] font-medium cursor-pointer ${
                            (selectedElement.textShadow || 'none') === sp.value
                              ? 'border-[#0F766E] bg-teal-50 text-[#0F766E]'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {isBn ? sp.labelBn : sp.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Highlight Box Background */}
                  <div className="grid grid-cols-2 gap-2.5 items-end">
                    <div>
                      <label className="text-[10.5px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'ব্যাকগ্রাউন্ড পিল' : 'Text Highlight'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={selectedElement.textBgColor && selectedElement.textBgColor !== 'none' ? selectedElement.textBgColor : '#ffffff'}
                          onChange={(e) =>
                            updateElement(selectedElement.id, {
                              textBgColor: e.target.value,
                              textPadding: selectedElement.textPadding || 6,
                              borderRadius: selectedElement.borderRadius || 8,
                            })
                          }
                          className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => updateElement(selectedElement.id, { textBgColor: 'none', textPadding: 0 })}
                          className="text-[10px] text-slate-500 hover:text-rose-600 underline cursor-pointer"
                        >
                          {isBn ? 'সরান' : 'Clear'}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10.5px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'প্যাডিং' : 'Padding'} ({selectedElement.textPadding || 0}px)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        value={selectedElement.textPadding || 0}
                        onChange={(e) => updateElement(selectedElement.id, { textPadding: Number(e.target.value) })}
                        className="w-full accent-[#0F766E]"
                      />
                    </div>
                  </div>
                </>
              )}

              {selectedElement.type === 'shape' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'বর্ডার রঙ' : 'Stroke'}
                      </label>
                      <input
                        type="color"
                        value={selectedElement.strokeColor || '#0F766E'}
                        onChange={(e) => updateElement(selectedElement.id, { strokeColor: e.target.value })}
                        className="w-full h-8 rounded border border-slate-200 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'ভিতরের রঙ' : 'Fill'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={selectedElement.fillColor && selectedElement.fillColor !== 'none' ? selectedElement.fillColor : '#ffffff'}
                          onChange={(e) => updateElement(selectedElement.id, { fillColor: e.target.value })}
                          className="flex-1 h-8 rounded border border-slate-200 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => updateElement(selectedElement.id, { fillColor: 'none' })}
                          className="px-2 py-1.5 rounded border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {isBn ? 'ফাঁকা' : 'None'}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                      {isBn ? 'বর্ডার পুরুত্ব' : 'Stroke Width'} ({selectedElement.strokeWidth || 2})
                    </label>
                    <input
                      type="range"
                      min={0.5}
                      max={6}
                      step={0.5}
                      value={selectedElement.strokeWidth || 2}
                      onChange={(e) => updateElement(selectedElement.id, { strokeWidth: Number(e.target.value) })}
                      className="w-full accent-[#0F766E]"
                    />
                  </div>
                </div>
              )}

              {selectedElement.type === 'image' && (
                <div>
                  <label className="text-[11px] font-medium text-slate-500 block mb-1">
                    {isBn ? 'কোণা গোলাকার' : 'Corner Radius'} ({selectedElement.borderRadius || 0}px)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    value={selectedElement.borderRadius || 0}
                    onChange={(e) => updateElement(selectedElement.id, { borderRadius: Number(e.target.value) })}
                    className="w-full accent-[#0F766E]"
                  />
                </div>
              )}

              {/* Shared Position / Centering / Size / Opacity / Rotation */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateElement(selectedElement.id, { x: 50 })}
                    className="py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-[10.5px] font-semibold text-slate-700 cursor-pointer"
                  >
                    {isBn ? '↔ আনুভূমিক সেন্টার' : '↔ Center X'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateElement(selectedElement.id, { y: 50 })}
                    className="py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-[10.5px] font-semibold text-slate-700 cursor-pointer"
                  >
                    {isBn ? '↕ উল্লম্ব সেন্টার' : '↕ Center Y'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                      {isBn ? 'প্রস্থ' : 'Width'} ({Math.round(selectedElement.width)}%)
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={selectedElement.width}
                      onChange={(e) => updateElement(selectedElement.id, { width: Number(e.target.value) })}
                      className="w-full accent-[#0F766E]"
                    />
                  </div>
                  {selectedElement.type !== 'text' && (
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">
                        {isBn ? 'উচ্চতা' : 'Height'} ({Math.round(selectedElement.height)}%)
                      </label>
                      <input
                        type="range"
                        min={2}
                        max={100}
                        value={selectedElement.height}
                        onChange={(e) => updateElement(selectedElement.id, { height: Number(e.target.value) })}
                        className="w-full accent-[#0F766E]"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                      {isBn ? 'ঘূর্ণন' : 'Rotate'} ({selectedElement.rotation}°)
                    </label>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedElement.rotation}
                      onChange={(e) => updateElement(selectedElement.id, { rotation: Number(e.target.value) })}
                      className="w-full accent-[#0F766E]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                      {isBn ? 'স্বচ্ছতা' : 'Opacity'} ({Math.round(selectedElement.opacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedElement.opacity}
                      onChange={(e) => updateElement(selectedElement.id, { opacity: Number(e.target.value) })}
                      className="w-full accent-[#0F766E]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Preview Modal */}
      {showPreview && (
        <div
          className="fixed inset-0 z-[10025] bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setShowPreview(false)}
        >
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="absolute -top-10 right-0 text-white/90 hover:text-white inline-flex items-center gap-1 text-xs cursor-pointer"
            >
              <X className="w-4 h-4" /> {isBn ? 'বন্ধ করুন' : 'Close'}
            </button>
            <div
              style={{
                width: `${Math.min(420, window.innerWidth - 48)}px`,
                height: `${Math.round(Math.min(420, window.innerWidth - 48) * (preset.heightIn / preset.widthIn))}px`,
              }}
              className="rounded-lg overflow-hidden shadow-2xl"
            >
              {renderCanvasContent(false)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
