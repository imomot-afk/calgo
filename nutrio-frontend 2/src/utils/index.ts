import { format, parseISO, differenceInYears } from 'date-fns';
import { ru } from 'date-fns/locale';

// =================
// DATE UTILS
// =================

export const formatDate = (date: string | Date, formatStr: string = 'dd MMM yyyy'): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, formatStr, { locale: ru });
  } catch {
    return '';
  }
};

export const getTodayString = (): string => {
  return new Date().toISOString().split('T')[0];
};

export const getAge = (birthDate: string): number => {
  try {
    return differenceInYears(new Date(), parseISO(birthDate));
  } catch {
    return 0;
  }
};

// =================
// NUTRITION UTILS
// =================

export const calculateMacros = (
  items: Array<{
    weight_g: number;
    kcal_per_100g: number;
    protein_per_100g: number;
    fat_per_100g: number;
    carbs_per_100g: number;
  }>
) => {
  return items.reduce(
    (acc, item) => {
      const factor = item.weight_g / 100;
      return {
        kcal: acc.kcal + item.kcal_per_100g * factor,
        protein: acc.protein + item.protein_per_100g * factor,
        fat: acc.fat + item.fat_per_100g * factor,
        carbs: acc.carbs + item.carbs_per_100g * factor,
      };
    },
    { kcal: 0, protein: 0, fat: 0, carbs: 0 }
  );
};

export const formatMacros = (value: number, unit: string = 'г'): string => {
  return `${Math.round(value)} ${unit}`;
};

export const getPercentageOfGoal = (eaten: number, goal: number): number => {
  if (goal === 0) return 0;
  return Math.round((eaten / goal) * 100);
};

// =================
// IMAGE UTILS
// =================

export const compressImage = async (file: File, maxSizeMB: number = 1): Promise<File> => {
  const { default: imageCompression } = await import('browser-image-compression');
  
  const options = {
    maxSizeMB,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    console.error('Image compression failed:', error);
    return file;
  }
};

export const readFileAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// =================
// VALIDATION UTILS
// =================

export const validateAge = (birthDate: string): boolean => {
  const age = getAge(birthDate);
  return age >= 14 && age <= 90;
};

export const validateHeight = (height: number): boolean => {
  return height >= 120 && height <= 230;
};

export const validateWeight = (weight: number): boolean => {
  return weight >= 35 && weight <= 300;
};

export const validateCalories = (calories: number): boolean => {
  return calories >= 1000 && calories <= 6000;
};

// =================
// STRING UTILS
// =================

export const truncate = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};

export const capitalize = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

// =================
// PLAN UTILS
// =================

export const getPlanName = (planType: string): string => {
  const names: Record<string, string> = {
    free: 'Бесплатный',
    trial: 'Триал',
    pro_monthly: 'PRO Месяц',
    pro_yearly: 'PRO Год',
    tokens: 'Токены',
  };
  return names[planType] || planType;
};

export const getPlanPrice = (planType: 'monthly' | 'yearly'): number => {
  return planType === 'monthly' ? 349 : 2799;
};

export const getYearlySavings = (): number => {
  const monthlyTotal = 349 * 12;
  const yearlyPrice = 2799;
  return Math.round(((monthlyTotal - yearlyPrice) / monthlyTotal) * 100);
};

// =================
// ANALYTICS UTILS
// =================

export const getDeviceInfo = () => {
  const tg = window.Telegram?.WebApp;
  return {
    platform: tg?.platform || 'web',
    version: tg?.version || 'unknown',
    source: tg ? 'miniapp' : 'pwa',
  };
};

// =================
// ERROR UTILS
// =================

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Неизвестная ошибка';
};

// =================
// MEAL TYPE UTILS
// =================

export const getMealTypeLabel = (mealType: string): string => {
  const labels: Record<string, string> = {
    breakfast: 'Завтрак',
    lunch: 'Обед',
    dinner: 'Ужин',
    snack: 'Перекус',
  };
  return labels[mealType] || mealType;
};

export const getMealTypeIcon = (mealType: string): string => {
  const icons: Record<string, string> = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍎',
  };
  return icons[mealType] || '🍽️';
};

// =================
// GOAL TYPE UTILS
// =================

export const getGoalTypeLabel = (goalType: string): string => {
  const labels: Record<string, string> = {
    weight_loss: 'Похудение',
    maintenance: 'Поддержание',
    muscle_gain: 'Набор массы',
    bulk: 'Масса',
  };
  return labels[goalType] || goalType;
};
