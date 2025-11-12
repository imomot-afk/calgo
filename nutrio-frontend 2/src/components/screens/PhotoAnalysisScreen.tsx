import React, { useState, useRef } from 'react';
import { Camera, Image as ImageIcon, X, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useTelegramWebApp } from '@/hooks/useTelegramWebApp';
import { analyzeApi, handleApiError } from '@/services/api';
import { compressImage } from '@/utils';
import type { AnalyzeResult } from '@/types';

interface PhotoAnalysisScreenProps {
  onBack: () => void;
  onAnalysisComplete: (result: AnalyzeResult, photoUrl: string) => void;
}

export const PhotoAnalysisScreen: React.FC<PhotoAnalysisScreenProps> = ({
  onBack,
  onAnalysisComplete,
}) => {
  const { hapticFeedback, hapticNotification, showBackButton, hideBackButton } = useTelegramWebApp();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    showBackButton(() => {
      hapticFeedback('light');
      onBack();
    });

    return () => {
      hideBackButton();
    };
  }, []);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Проверка типа файла
    if (!file.type.startsWith('image/')) {
      toast.error('Пожалуйста, выберите изображение');
      hapticNotification('error');
      return;
    }

    // Проверка размера (макс 10 МБ)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Изображение слишком большое (макс. 10 МБ)');
      hapticNotification('error');
      return;
    }

    hapticFeedback('medium');

    try {
      // Сжимаем изображение
      const compressedFile = await compressImage(file, 1);

      // Читаем для предпросмотра
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
      };
      reader.readAsDataURL(compressedFile);

      // Начинаем анализ
      await analyzeImage(compressedFile);
    } catch (error) {
      console.error('Image processing error:', error);
      toast.error('Ошибка обработки изображения');
      hapticNotification('error');
    }
  };

  const analyzeImage = async (file: File) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const { data } = await analyzeApi.analyzePhoto(file);
      
      hapticNotification('success');
      toast.success('Блюдо распознано!');

      // Передаём результат на следующий экран
      const photoUrl = URL.createObjectURL(file);
      onAnalysisComplete(data, photoUrl);
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      hapticNotification('error');
      toast.error(errorMessage);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const openCamera = () => {
    hapticFeedback('medium');
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.click();
    }
  };

  const openGallery = () => {
    hapticFeedback('medium');
    if (fileInputRef.current) {
      fileInputRef.current.removeAttribute('capture');
      fileInputRef.current.click();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm px-5 py-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              hapticFeedback('light');
              onBack();
            }}
            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X size={24} className="text-gray-700 dark:text-gray-300" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Анализ блюда
          </h1>
          <div className="w-10" /> {/* Spacer */}
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-8">
        {!selectedImage && !isAnalyzing && (
          <div className="w-full max-w-md space-y-4">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">📸</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Выберите фото блюда
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Я распознаю блюдо и посчитаю калории
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              leftIcon={<Camera size={24} />}
              onClick={openCamera}
            >
              Сделать фото
            </Button>

            <Button
              variant="secondary"
              size="lg"
              fullWidth
              leftIcon={<ImageIcon size={24} />}
              onClick={openGallery}
            >
              Выбрать из галереи
            </Button>

            <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Совет:</strong> Для лучшего результата сфотографируйте блюдо сверху при хорошем освещении
              </p>
            </div>
          </div>
        )}

        {isAnalyzing && (
          <Card className="w-full max-w-md p-8">
            <div className="text-center">
              <Loader2 className="animate-spin mx-auto mb-6 text-primary-500" size={64} />
              
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                Распознаю блюдо...
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Это займёт несколько секунд
              </p>

              {selectedImage && (
                <img
                  src={selectedImage}
                  alt="Analyzing"
                  className="w-full h-48 object-cover rounded-xl mb-4"
                />
              )}

              {/* Skeleton loaders */}
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mx-auto" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6 mx-auto" />
              </div>
            </div>
          </Card>
        )}

        {error && !isAnalyzing && (
          <Card className="w-full max-w-md p-8">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} className="text-red-500" />
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                Не удалось распознать
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {error}
              </p>

              {selectedImage && (
                <img
                  src={selectedImage}
                  alt="Failed"
                  className="w-full h-48 object-cover rounded-xl mb-6"
                />
              )}

              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    setError(null);
                    setSelectedImage(null);
                  }}
                >
                  Попробовать другое фото
                </Button>
                
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onClick={onBack}
                >
                  Вернуться назад
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
