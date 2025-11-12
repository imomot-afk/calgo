import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile, Plan, PlanType } from '@/types';

interface AppState {
  // User state
  user: UserProfile | null;
  plan: Plan | null;
  isAuthenticated: boolean;
  
  // App state
  currentScreen: string;
  isLoading: boolean;
  
  // Actions
  setUser: (user: UserProfile | null) => void;
  setPlan: (plan: Plan | null) => void;
  setAuthenticated: (isAuthenticated: boolean) => void;
  setCurrentScreen: (screen: string) => void;
  setLoading: (isLoading: boolean) => void;
  logout: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Initial state
      user: null,
      plan: null,
      isAuthenticated: false,
      currentScreen: 'splash',
      isLoading: false,

      // Actions
      setUser: (user) => set({ user }),
      
      setPlan: (plan) => set({ plan }),
      
      setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
      
      setCurrentScreen: (screen) => set({ currentScreen: screen }),
      
      setLoading: (isLoading) => set({ isLoading }),
      
      logout: () => set({
        user: null,
        plan: null,
        isAuthenticated: false,
        currentScreen: 'splash',
      }),
    }),
    {
      name: 'nutrio-storage',
      partialize: (state) => ({
        user: state.user,
        plan: state.plan,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Селекторы для удобства
export const selectUser = (state: AppState) => state.user;
export const selectPlan = (state: AppState) => state.plan;
export const selectIsAuthenticated = (state: AppState) => state.isAuthenticated;
export const selectPlanType = (state: AppState): PlanType => state.plan?.plan_type || 'free';
export const selectIsProfileCompleted = (state: AppState) => state.user?.profile_completed || false;
