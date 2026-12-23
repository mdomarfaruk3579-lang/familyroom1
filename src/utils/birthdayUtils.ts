const bnToEnMap: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

const enToBnMap: Record<string, string> = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
};

export function toBengaliNumeral(num: number | string): string {
  return String(num).replace(/[0-9]/g, d => enToBnMap[d] || d);
}

export function toBengaliOrdinal(num: number): string {
  const bn = toBengaliNumeral(num);
  if (num === 1) return `${bn}ম`;
  if (num === 2) return `${bn}য়`;
  if (num === 3) return `${bn}য়`;
  if (num === 4) return `${bn}র্থ`;
  return `${bn}তম`;
}

const monthNamesMap: Record<string, number> = {
  'jan': 1, 'january': 1, 'জানুয়ারি': 1, 'জানুয়ারি': 1,
  'feb': 2, 'february': 2, 'ফেব্রুয়ারি': 2, 'ফেব্রুয়ারি': 2,
  'mar': 3, 'march': 3, 'মার্চ': 3,
  'apr': 4, 'april': 4, 'এপ্রিল': 4,
  'may': 5, 'মে': 5,
  'jun': 6, 'june': 6, 'জুন': 6,
  'jul': 7, 'july': 7, 'জুলাই': 7,
  'aug': 8, 'august': 8, 'আগস্ট': 8,
  'sep': 9, 'september': 9, 'সেপ্টেম্বর': 9,
  'oct': 10, 'october': 10, 'অক্টোবর': 10,
  'nov': 11, 'november': 11, 'নভেম্বর': 11,
  'dec': 12, 'december': 12, 'ডিসেম্বর': 12,
};

export interface BirthdayStatus {
  day: number;
  month: number;
  year?: number;
  daysDiff: number;
  isToday: boolean;
  isUpcoming: boolean;
  isPassed: boolean;
  statusText: string;
}

export function parseBirthday(dobStr?: string): { day: number; month: number; year?: number } | null {
  if (!dobStr || typeof dobStr !== 'string') return null;
  let str = dobStr.replace(/[০-৯]/g, d => bnToEnMap[d] || d).trim();
  str = str.replace(/[\u200B-\u200D\uFEFF]/g, '');

  const lowerStr = str.toLowerCase();
  for (const [mName, mNum] of Object.entries(monthNamesMap)) {
    if (lowerStr.includes(mName)) {
      const nums = str.match(/\d+/g);
      if (nums && nums.length >= 1) {
        const day = parseInt(nums[0], 10);
        const year = nums[1] ? parseInt(nums[1], 10) : undefined;
        if (day >= 1 && day <= 31) {
          return { day, month: mNum, year };
        }
      }
    }
  }

  const ymdMatch = str.match(/(?:^|[^\d])(\d{4})\s*[\/\-\.]\s*(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})(?:$|[^\d])/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { day, month, year };
    }
  }

  const dmyMatch = str.match(/(?:^|[^\d])(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})(?:\s*[\/\-\.]\s*(\d{2,4}))?(?:$|[^\d])/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    let year = dmyMatch[3] ? parseInt(dmyMatch[3], 10) : undefined;
    if (year && year < 100) year += 1900;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { day, month, year };
    }
  }

  return null;
}

export function getBirthdayWindowStatus(
  day: number,
  month: number,
  year?: number,
  eventType: 'birthday' | 'anniversary' = 'birthday'
): BirthdayStatus | null {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const currentYear = now.getFullYear();

  const eventThisYear = new Date(currentYear, month - 1, day, 0, 0, 0, 0);
  const eventNextYear = new Date(currentYear + 1, month - 1, day, 0, 0, 0, 0);
  const eventLastYear = new Date(currentYear - 1, month - 1, day, 0, 0, 0, 0);

  const diffThis = Math.round((eventThisYear.getTime() - today.getTime()) / 86400000);
  const diffNext = Math.round((eventNextYear.getTime() - today.getTime()) / 86400000);
  const diffLast = Math.round((eventLastYear.getTime() - today.getTime()) / 86400000);

  let diff: number | null = null;
  if (diffThis >= -5 && diffThis <= 30) diff = diffThis;
  else if (diffNext >= -5 && diffNext <= 30) diff = diffNext;
  else if (diffLast >= -5 && diffLast <= 30) diff = diffLast;

  if (diff === null) return null;

  const isToday = diff === 0;
  const isPassed = diff < 0 && diff >= -5;
  const isUpcoming = diff > 0 && diff <= 30;

  const eventLabel = eventType === 'anniversary' ? 'বিবাহবার্ষিকী' : 'জন্মদিন';

  let statusText = '';
  if (isToday) {
    statusText = `আজকে ${eventLabel}! 🎉`;
  } else if (isPassed) {
    if (diff === -1) {
      statusText = `গতকাল ${eventLabel} ছিল`;
    } else {
      statusText = `${toBengaliNumeral(Math.abs(diff))} দিন আগে ${eventLabel} ছিল`;
    }
  } else {
    statusText = `আর ${toBengaliNumeral(diff)} দিন বাকি`;
  }

  return {
    day,
    month,
    year,
    daysDiff: diff,
    isToday,
    isUpcoming,
    isPassed,
    statusText,
  };
}
