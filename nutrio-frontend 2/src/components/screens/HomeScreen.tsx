import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, TrendingUp, User, Plus, Trash2, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, addDays, subDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressRing } from '../ui/ProgressRing';
import { mealsApi, userApi } from '@/services/api';
import { useTelegramWebApp } from '@/hooks/useTelegramWebApp';
import { formatMacros, getMealTypeLabel, getMealTypeIcon, getTodayString } from '@/utils';
import type { Meal } from '@/types';

interface HomeScreenProps {
  onPhotoAnalysis: () => void;
  onProgress: () => void;
  onProfile: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onPhotoAnalysis,
  onProgress,
  onProfile,
}) => {
  const queryClient = useQueryClient();
  const { hapticFeedback, hapticNotification } = useTelegramWebApp();
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [deletedMealId, setDeletedMealId] = useState<number | null>(null);
  const [undoTimeout, setUndoTimeout] = useState<NodeJS.Timeout | null>(null);

  // Получаем блюда за выбранный день
  const { data: meals = [], isLoading: mealsLoading } = useQuery({
    queryKey: ['meals', selectedDate],
    queryFn: () => mealsApi.getMeals(selectedDate).then(res => res.data),
  });

  // Получаем прогресс за день
  const { data: dailyProgress } = useQuery({
    queryKey: ['daily-progress', selectedDate],
    queryFn: () => userApi.getDailyProgress(selectedDate).then(res => res.data),
  });

  // Удаление блюда
  const deleteMutation = useMutation({
    mutationFn: (id: number) => mealsApi.deleteMeal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals', selectedDate] });
      queryClient.invalidateQueries({ queryKey: ['daily-progress', selectedDate] });
      hapticNotification('success');
    },
  });

  // Отмена удаления
  const undoMutation = useMutation({
    mutationFn: (id: number) => mealsApi.undoDelete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals', selectedDate] });
      queryClient.invalidateQueries({ queryKey: ['daily-progress', selectedDate] });
      setDeletedMealId(null);
      if (undoTimeout) clearTimeout(undoTimeout);
      toast.success('Восстановлено');
      hapticNotification('success');
    },
  });

  // Обработка удаления с undo
  const handleDelete = (mealId: number) => {
    hapticFeedback('medium');
    setDeletedMealId(mealId);
    deleteMutation.mutate(mealId);

    // Показываем toast с кнопкой отмены
    const toastId = toast.success(
      (t) => (
        <div className="flex items-center gap-3">
          <span>Блюдо удалено</span>
          <button
            onClick={() => {
              undoMutation.mutate(mealId);
              toast.dismiss(t.id);
            }}
            className="px-3 py-1 bg-white text-primary-500 rounded-lg font-medium"
          >
            Отменить
          </button>
        </div>
      ),
      { duration: 5000 }
    );

    // Автоматически скрываем через 5 секунд
    const timeout = setTimeout(() => {
      setDeletedMealId(null);
      toast.dismiss(toastId);
    }, 5000);

    setUndoTimeout(timeout);
  };

  // Генерируем неделю для календаря
  const weekDays = eachDayOfInterval({
    start: startOfWeek(new Date(selectedDate), { weekStartsOn: 1 }),
    end: endOfWeek(new Date(selectedDate), { weekStartsOn: 1 }),
  });

  const progress = dailyProgress?.percent_complete || 0;
  const eatenKcal = dailyProgress?.eaten_kcal || 0;
  const goalKcal = dailyProgress?.goal_kcal || 2000;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm px-5 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Nutrio AI
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => {
                hapticFeedback('light');
                onProgress();
              }}
              className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <TrendingUp size={24} className="text-gray-700 dark:text-gray-300" />
            </button>
            <button
              onClick={() => {
                hapticFeedback('light');
                onProfile();
              }}
              className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <User size={24} className="text-gray-700 dark:text-gray-300" />
            </button>
          </div>
        </div>
      </header>

      {/* Horizontal Calendar */}
      <div className="bg-white dark:bg-gray-800 px-5 py-4 overflow-x-auto custom-scrollbar">
        <div className="flex gap-3 min-w-max">
          {weekDays.map((day) => {
            const isSelected = isSameDay(day, new Date(selectedDate));
            const isToday = isSameDay(day, new Date());
            
            return (
              <button
                key={day.toISOString()}
                onClick={() => {
                  hapticFeedback('light');
                  setSelectedDate(format(day, 'yyyy-MM-dd'));
                }}
                className={`
                  flex flex-col items-center gap-1 px-4 py-3 rounded-2xl min-w-[70px]
                  transition-all duration-200
                  ${isSelected 
                    ? 'bg-primary-500 text-white shadow-lg' 
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }
                `}
              >
                <span className="text-xs font-medium uppercase">
                  {format(day, 'EEE', { locale: ru })}
                </span>
                <span className="text-2xl font-bold">
                  {format(day, 'd')}
                </span>
                {isToday && !isSelected && (
                  <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress Card */}
      <div className="px-5 py-6">
        <Card className="p-6">
          <div className="flex flex-col items-center">
            <ProgressRing progress={progress} size={180}>
              <div className="text-center">
                <div className="text-4xl font-bold text-gray-900 dark:text-white">
                  {Math.round(eatenKcal)}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  из {goalKcal} ккал
                </div>
                <div className="text-lg font-semibold text-primary-500 mt-1">
                  {progress}%
                </div>
              </div>
            </ProgressRing>

            {/* Macros */}
            <div className="grid grid-cols-3 gap-6 w-full mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <div className="text-center">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Белки</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {formatMacros(dailyProgress?.eaten_protein_g || 0)}
                </div>
                <div className="text-xs text-gray-400">
                  / {formatMacros(dailyProgress?.goal_protein_g || 0)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Жиры</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {formatMacros(dailyProgress?.eaten_fat_g || 0)}
                </div>
                <div className="text-xs text-gray-400">
                  / {formatMacros(dailyProgress?.goal_fat_g || 0)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Углеводы</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {formatMacros(dailyProgress?.eaten_carbs_g || 0)}
                </div>
                <div className="text-xs text-gray-400">
                  / {formatMacros(dailyProgress?.goal_carbs_g || 0)}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Add Photo Button */}
      <div className="px-5 mb-6">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          leftIcon={<Camera size={20} />}
          onClick={() => {
            hapticFeedback('medium');
            onPhotoAnalysis();
          }}
        >
          Посчитать по фото
        </Button>
      </div>

      {/* Meals List */}
      <div className="px-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          {isSameDay(new Date(selectedDate), new Date()) ? 'Сегодня вы ели' : 'В этот день вы ели'}
        </h2>

        {mealsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : meals.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="text-6xl mb-4">📸</div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Загрузите фото блюда — я оценю калории за секунды
            </p>
            <Button
              variant="outline"
              size="md"
              leftIcon={<Plus size={18} />}
              onClick={onPhotoAnalysis}
            >
              Добавить блюдо
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {meals.map((meal) => {
              const totalKcal = meal.items.reduce((sum, item) => {
                return sum + (item.kcal_per_100g * item.weight_g) / 100;
              }, 0);

              const totalProtein = meal.items.reduce((sum, item) => {
                return sum + (item.protein_per_100g * item.weight_g) / 100;
              }, 0);

              const totalFat = meal.items.reduce((sum, item) => {
                return sum + (item.fat_per_100g * item.weight_g) / 100;
              }, 0);

              const totalCarbs = meal.items.reduce((sum, item) => {
                return sum + (item.carbs_per_100g * item.weight_g) / 100;
              }, 0);

              return (
                <Card key={meal.id} className="relative overflow-hidden">
                  {/* Swipe to delete overlay */}
                  <div className="absolute inset-y-0 right-0 flex items-center justify-end pr-5 bg-red-500 w-20">
                    <Trash2 size={20} className="text-white" />
                  </div>

                  {/* Main content */}
                  <div
                    className="relative bg-white dark:bg-gray-800 p-4"
                    onTouchStart={(e) => {
                      const touch = e.touches[0];
                      const startX = touch.clientX;
                      
                      const handleMove = (e: TouchEvent) => {
                        const currentX = e.touches[0].clientX;
                        const diff = startX - currentX;
                        
                        if (diff > 100) {
                          handleDelete(meal.id);
                          document.removeEventListener('touchmove', handleMove);
                        }
                      };
                      
                      document.addEventListener('touchmove', handleMove);
                      document.addEventListener('touchend', () => {
                        document.removeEventListener('touchmove', handleMove);
                      }, { once: true });
                    }}
                  >
                    <div className="flex gap-4">
                      {/* Photo */}
                      <div className="flex-shrink-0">
                        {meal.photo_url ? (
                          <img
                            src={meal.photo_url}
                            alt="Meal"
                            className="w-20 h-20 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-3xl">
                            🍽️
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                            {meal.items[0]?.food_title || 'Блюдо'}
                          </h3>
                          <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {getMealTypeIcon(meal.meal_type)} {getMealTypeLabel(meal.meal_type)}
                          </span>
                        </div>

                        <div className="text-2xl font-bold text-primary-500 mb-1">
                          {Math.round(totalKcal)} ккал
                        </div>

                        <div className="flex gap-3 text-xs text-gray-500 dark:text-gray-400">
                          <span>Б {Math.round(totalProtein)}г</span>
                          <span>Ж {Math.round(totalFat)}г</span>
                          <span>У {Math.round(totalCarbs)}г</span>
                        </div>

                        <div className="text-xs text-gray-400 mt-2">
                          {format(new Date(meal.created_at), 'HH:mm')}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
