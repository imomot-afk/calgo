import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useTelegramWebApp } from './hooks/useTelegramWebApp';
import { useAppStore } from './store/appStore';
import { authApi } from './services/api';
import { analyticsApi } from './services/api';

// Screens
import { HomeScreen } from './components/screens/HomeScreen';
import { PhotoAnalysisScreen } from './components/screens/PhotoAnalysisScreen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 минут
      cacheTime: 1000 * 60 * 30, // 30 минут
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

type Screen = 'home' | 'photo-analysis' | 'meal-result' | 'progress' | 'profile';

function AppContent() {
  const { isReady, user, initData, colorScheme } = useTelegramWebApp();
  const { setUser, setPlan, setAuthenticated, setLoading } = useAppStore();
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [isInitialized, setIsInitialized] = useState(false);

  // Инициализация приложения
  useEffect(() => {
    const initApp = async () => {
      if (!isReady) return;

      setLoading(true);

      try {
        // Отправляем событие открытия приложения
        await analyticsApi.trackEvent({
          event_name: 'app_opened',
          properties: {
            platform: window.Telegram?.WebApp?.platform,
          },
        });

        // Если есть Telegram данные, верифицируем
        if (initData) {
          await authApi.verifyTelegram();
          
          // Получаем данные пользователя
          const { data } = await authApi.getMe();
          setUser(data.user);
          setPlan(data.plan);
          setAuthenticated(true);

          await analyticsApi.trackEvent({
            event_name: 'tg_auth_ok',
            user_id: data.user.id,
          });
        }
      } catch (error) {
        console.error('Initialization error:', error);
        
        await analyticsApi.trackEvent({
          event_name: 'tg_auth_fail',
        });
      } finally {
        setLoading(false);
        setIsInitialized(true);
      }
    };

    initApp();
  }, [isReady, initData]);

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {currentScreen === 'home' && (
        <HomeScreen
          onPhotoAnalysis={() => setCurrentScreen('photo-analysis')}
          onProgress={() => setCurrentScreen('progress')}
          onProfile={() => setCurrentScreen('profile')}
        />
      )}

      {currentScreen === 'photo-analysis' && (
        <PhotoAnalysisScreen
          onBack={() => setCurrentScreen('home')}
          onAnalysisComplete={(result, photoUrl) => {
            // TODO: Navigate to meal result screen
            setCurrentScreen('home');
          }}
        />
      )}

      {/* Toast notifications */}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: colorScheme === 'dark' ? '#1f2937' : '#ffffff',
            color: colorScheme === 'dark' ? '#ffffff' : '#111827',
            borderRadius: '12px',
            padding: '12px 16px',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#ffffff',
            },
          },
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
