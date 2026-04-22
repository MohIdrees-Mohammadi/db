// Format number to standard Western numerals with thousands separator
export const formatNumber = (num: number): string => {
  return num.toLocaleString('en-US');
};

// Format currency with AFN suffix
export const formatCurrency = (amount: number): string => {
  return `${formatNumber(amount)} AFN`;
};

// Afghan (Dari) month names for the Solar Hijri calendar
const AFGHAN_MONTHS = [
  'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
  'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'
];

// Convert Persian/Iranian month name to Afghan/Dari equivalent
const iranianToAfghanMonth = (persianDate: string): string => {
  const iranianMonths = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];
  let result = persianDate;
  iranianMonths.forEach((iranian, i) => {
    result = result.replace(iranian, AFGHAN_MONTHS[i]);
  });
  return result;
};

// Format date to Afghan Solar Hijri with Western numerals
export const formatPersianDate = (date?: Date | string): string => {
  const d = date ? new Date(date) : new Date();
  const persianDate = d.toLocaleDateString('fa-IR');
  // Convert Persian numerals to Western and Iranian months to Afghan
  const westernNumerals = persianDate.replace(/[۰-۹]/g, digit => 
    '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)]
  );
  return iranianToAfghanMonth(westernNumerals);
};

// Format date with full Afghan month name (e.g., "1404 دلو 17, جمعه")
export const formatAfghanDateFull = (date?: Date | string): string => {
  const d = date ? new Date(date) : new Date();
  const persianDate = d.toLocaleDateString('fa-IR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const westernNumerals = persianDate.replace(/[۰-۹]/g, digit => 
    '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)]
  );
  return iranianToAfghanMonth(westernNumerals);
};