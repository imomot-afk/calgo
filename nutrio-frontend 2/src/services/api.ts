import axios, { AxiosError } from 'axios';
import type {
  UserProfile,
  Plan,
  Meal,
  AnalyzeResult,
  DailyProgress,
  AIRecommendation,
  Invoice,
  UserTokens,
  AnalyticsEventData,
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Получаем initData из Telegram WebApp
const getInitData = () => {
  return window.Telegram?.WebApp?.initData || '';
};

// Создаём axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 секунд
});

// Добавляем initData в каждый запрос
apiClient.interceptors.request.use(
  (config) => {
    const initData = getInitData();
    if (initData) {
      config.headers['X-Telegram-Init-Data'] = initData;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Обработка ошибок
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      console.error('Authentication failed');
      // Можно добавить редирект на экран ошибки авторизации
    }
    
    if (error.response?.status === 429) {
      console.error('Rate limit exceeded');
    }

    return Promise.reject(error);
  }
);

// =================
// AUTH API
// =================
export const authApi = {
  // Верификация Telegram initData
  verifyTelegram: async () => {
    return apiClient.post('/auth/telegram');
  },

  // Получить информацию о текущем пользователе
  getMe: async () => {
    return apiClient.get<{
      user: UserProfile;
      plan: Plan;
      tokens: UserTokens;
    }>('/user/me');
  },
};

// =================
// USER API
// =================
export const userApi = {
  // Обновить профиль
  updateProfile: async (data: Partial<UserProfile>) => {
    return apiClient.patch<UserProfile>('/user/profile', data);
  },

  // Обновить цели (калории и БЖУ)
  updateGoals: async (data: {
    daily_kcal_goal: number;
    daily_protein_g: number;
    daily_fat_g: number;
    daily_carbs_g: number;
  }) => {
    return apiClient.patch<UserProfile>('/user/goals', data);
  },

  // Получить прогресс за день
  getDailyProgress: async (date: string) => {
    return apiClient.get<DailyProgress>(`/user/daily-progress?date=${date}`);
  },

  // Получить прогресс за период
  getProgressHistory: async (period: '7d' | '30d' | '90d' | '180d' | '365d' | 'all') => {
    return apiClient.get<DailyProgress[]>(`/user/progress?period=${period}`);
  },

  // Записать вес
  logWeight: async (weight_kg: number, date?: string) => {
    return apiClient.post('/user/weight', {
      weight_kg,
      date: date || new Date().toISOString().split('T')[0],
    });
  },

  // Получить историю веса
  getWeightHistory: async () => {
    return apiClient.get<Array<{ date: string; weight_kg: number }>>('/user/weight');
  },
};

// =================
// MEALS API
// =================
export const mealsApi = {
  // Получить блюда за день
  getMeals: async (date: string) => {
    return apiClient.get<Meal[]>(`/meals?date=${date}`);
  },

  // Создать блюдо
  createMeal: async (data: {
    date: string;
    meal_type: Meal['meal_type'];
    photo_url?: string;
    items: Omit<Meal['items'][0], 'id' | 'meal_id'>[];
  }) => {
    return apiClient.post<Meal>('/meals', data);
  },

  // Обновить блюдо
  updateMeal: async (id: number, data: Partial<Meal>) => {
    return apiClient.patch<Meal>(`/meals/${id}`, data);
  },

  // Удалить блюдо (soft delete)
  deleteMeal: async (id: number) => {
    return apiClient.delete(`/meals/${id}`);
  },

  // Отменить удаление
  undoDelete: async (id: number) => {
    return apiClient.post(`/meals/${id}/undo`);
  },
};

// =================
// ANALYZE API
// =================
export const analyzeApi = {
  // Анализировать фото блюда
  analyzePhoto: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);

    return apiClient.post<AnalyzeResult>('/analyze', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 20000, // 20 секунд для анализа
    });
  },

  // Проверить доступные токены
  checkTokens: async () => {
    return apiClient.get<UserTokens>('/analyze/tokens');
  },
};

// =================
// AI API
// =================
export const aiApi = {
  // Получить AI рекомендацию по калориям и БЖУ
  getRecommendation: async (profile: {
    birth_date: string;
    gender: string;
    height_cm: number;
    weight_kg: number;
    activity_level: string;
    goal?: string;
  }) => {
    return apiClient.post<AIRecommendation>('/ai/plan', profile);
  },
};

// =================
// PAYMENTS API
// =================
export const paymentsApi = {
  // Создать инвойс для подписки
  createInvoice: async (plan: 'monthly' | 'yearly') => {
    return apiClient.post<Invoice>('/payments/invoice', { plan });
  },

  // Активировать триал
  startTrial: async () => {
    return apiClient.post<{ success: boolean; expires_at: string }>('/trial/start');
  },

  // Отменить подписку
  cancelSubscription: async () => {
    return apiClient.post('/payments/cancel');
  },

  // Получить статус подписки
  getSubscriptionStatus: async () => {
    return apiClient.get<Plan>('/payments/status');
  },
};

// =================
// ANALYTICS API
// =================
export const analyticsApi = {
  // Отправить событие аналитики
  trackEvent: async (data: AnalyticsEventData) => {
    return apiClient.post('/analytics/event', data);
  },
};

// =================
// HELPER FUNCTIONS
// =================

// Обработка ошибок API
export const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message || error.message;
    
    if (error.response?.status === 429) {
      return 'Слишком много запросов. Подождите немного и попробуйте снова.';
    }
    
    if (error.response?.status === 401) {
      return 'Ошибка авторизации. Перезапустите приложение.';
    }
    
    if (error.code === 'ECONNABORTED') {
      return 'Время ожидания истекло. Проверьте подключение к интернету.';
    }
    
    return message || 'Произошла ошибка. Попробуйте позже.';
  }
  
  return 'Неизвестная ошибка';
};
