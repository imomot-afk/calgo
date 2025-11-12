// Типы для пользователя
export interface UserProfile {
  id: number;
  telegram_id: number;
  username?: string;
  first_name: string;
  name?: string;
  birth_date?: string;
  gender?: 'male' | 'female' | 'other';
  height_cm?: number;
  weight_kg?: number;
  activity_level?: 'low' | 'medium' | 'high';
  daily_kcal_goal?: number;
  daily_protein_g?: number;
  daily_fat_g?: number;
  daily_carbs_g?: number;
  profile_completed: boolean;
  created_at: string;
}

// Типы для подписки
export type PlanType = 'free' | 'trial' | 'pro_monthly' | 'pro_yearly' | 'tokens';

export interface Plan {
  id: number;
  user_id: number;
  plan_type: PlanType;
  started_at: string;
  expires_at?: string;
  cancel_at_period_end: boolean;
}

// Типы для блюд
export interface MealItem {
  id: number;
  meal_id: number;
  food_title: string;
  weight_g: number;
  kcal_per_100g: number;
  protein_per_100g: number;
  fat_per_100g: number;
  carbs_per_100g: number;
  servings: number;
  confidence_pct?: number;
}

export interface Meal {
  id: number;
  user_id: number;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  photo_url?: string;
  created_at: string;
  deleted_at?: string;
  items: MealItem[];
}

// Типы для анализа фото
export interface AnalyzeResult {
  dish_title: string;
  confidence: number;
  servings: number;
  weight_g: number;
  totals: {
    kcal: number;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
  };
  items: {
    food_title: string;
    weight_g: number;
    kcal_per_100g: number;
    protein_per_100g: number;
    fat_per_100g: number;
    carbs_per_100g: number;
  }[];
}

// Типы для прогресса
export interface DailyProgress {
  date: string;
  eaten_kcal: number;
  eaten_protein_g: number;
  eaten_fat_g: number;
  eaten_carbs_g: number;
  goal_kcal: number;
  goal_protein_g: number;
  goal_fat_g: number;
  goal_carbs_g: number;
  percent_complete: number;
}

// Типы для AI рекомендаций
export interface AIRecommendation {
  calories: number;
  protein: number;
  fats: number;
  carbs: number;
  goal_type: 'weight_loss' | 'maintenance' | 'muscle_gain' | 'bulk';
  description: string;
}

// Типы для платежей
export interface Invoice {
  invoice_id: string;
  invoice_link: string;
  amount_rub: number;
  plan_type: 'monthly' | 'yearly';
}

// Типы для токенов
export interface UserTokens {
  user_id: number;
  analyses_today: number;
  analyses_remaining: number;
  last_reset_date: string;
}

// Типы для аналитики
export type AnalyticsEvent = 
  | 'app_opened'
  | 'tg_auth_ok'
  | 'tg_auth_fail'
  | 'profile_completed'
  | 'goal_set'
  | 'analyze_start'
  | 'analyze_ok'
  | 'analyze_error'
  | 'dish_saved'
  | 'limit_reached'
  | 'paywall_view'
  | 'invoice_created'
  | 'payment_success'
  | 'pro_active'
  | 'meal_deleted'
  | 'progress_opened'
  | 'settings_opened'
  | 'trial_started';

export interface AnalyticsEventData {
  event_name: AnalyticsEvent;
  user_id?: number;
  plan?: PlanType;
  source?: 'miniapp' | 'pwa';
  properties?: Record<string, any>;
}
