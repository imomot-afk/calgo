# 🥗 Nutrio AI - Frontend

Telegram Mini App для подсчёта калорий по фото.

## 🚀 Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Настройка переменных окружения

Создайте файл `.env`:

```env
VITE_API_URL=http://localhost:3000/api
VITE_TELEGRAM_BOT_TOKEN=8267437106:AAE0nGXBdl9t3YpvGD4hnPWkcq_E3ALvkwE
```

### 3. Запуск dev-сервера

```bash
npm run dev
```

Приложение будет доступно на `http://localhost:3001`

## 📦 Технологии

- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Vite** - сборщик
- **Tailwind CSS** - стили
- **Zustand** - state management
- **React Query** - кеширование данных
- **Axios** - HTTP клиент
- **date-fns** - работа с датами
- **react-hot-toast** - уведомления
- **Lucide React** - иконки

## 🏗️ Структура проекта

```
src/
├── components/
│   ├── screens/          # Экраны приложения
│   │   ├── HomeScreen.tsx
│   │   ├── PhotoAnalysisScreen.tsx
│   │   └── ...
│   └── ui/               # UI компоненты
│       ├── Button.tsx
│       ├── Input.tsx
│       ├── Card.tsx
│       └── ProgressRing.tsx
├── hooks/
│   └── useTelegramWebApp.ts  # Интеграция с Telegram
├── services/
│   └── api.ts            # API клиент
├── store/
│   └── appStore.ts       # Глобальное состояние
├── types/
│   └── index.ts          # TypeScript типы
├── utils/
│   └── index.ts          # Утилиты
├── App.tsx               # Главный компонент
├── main.tsx              # Entry point
└── index.css             # Глобальные стили
```

## 🔧 Настройка Telegram Mini App

### 1. Создайте бота через @BotFather

```
/newbot
Название: Nutrio AI
Username: nutrio_ai_bot
```

### 2. Настройте Mini App

```
/newapp
Выберите бота: @nutrio_ai_bot
Title: Nutrio AI
Description: Счётчик калорий по фото
Photo: [загрузите иконку]
Demo GIF: [опционально]
Web App URL: https://your-domain.com (или ngrok для разработки)
```

### 3. Для локальной разработки используйте ngrok

```bash
# Установите ngrok
npm install -g ngrok

# Запустите туннель
ngrok http 3001

# Используйте https URL от ngrok как Web App URL
```

## 📱 Тестирование

### В Telegram (рекомендуется)

1. Откройте бота в Telegram
2. Нажмите "Menu" → "Открыть приложение"

### В браузере (для разработки)

1. Откройте `http://localhost:3001`
2. Приложение будет работать с моковыми данными Telegram

## 🎨 Дизайн система

### Цвета

- **Primary**: `#0ea5e9` (Sky Blue)
- **Gray**: `#f9fafb` (Light) / `#111827` (Dark)

### Компоненты

#### Button

```tsx
<Button variant="primary" size="lg" fullWidth>
  Кнопка
</Button>
```

Варианты: `primary` | `secondary` | `outline` | `ghost` | `danger`  
Размеры: `sm` | `md` | `lg`

#### Input

```tsx
<Input
  label="Email"
  type="email"
  placeholder="your@email.com"
  error="Обязательное поле"
/>
```

#### Card

```tsx
<Card hoverable>
  <div className="p-4">Контент</div>
</Card>
```

#### ProgressRing

```tsx
<ProgressRing progress={75} size={180}>
  <div>75%</div>
</ProgressRing>
```

## 🔌 API Integration

### Авторизация

Каждый запрос автоматически включает `X-Telegram-Init-Data` header:

```typescript
import { authApi } from '@/services/api';

// Верификация Telegram пользователя
await authApi.verifyTelegram();

// Получение данных пользователя
const { data } = await authApi.getMe();
```

### Анализ фото

```typescript
import { analyzeApi } from '@/services/api';

const file = /* File from input */;
const { data } = await analyzeApi.analyzePhoto(file);

console.log(data.dish_title, data.totals.kcal);
```

### React Query кеширование

```typescript
import { useQuery } from '@tanstack/react-query';
import { mealsApi } from '@/services/api';

const { data: meals } = useQuery({
  queryKey: ['meals', date],
  queryFn: () => mealsApi.getMeals(date).then(res => res.data),
});
```

## 🚢 Деплой

### Production build

```bash
npm run build
```

### Preview

```bash
npm run preview
```

### Деплой на Vercel/Netlify

1. Подключите GitHub репозиторий
2. Укажите environment variables
3. Build command: `npm run build`
4. Output directory: `dist`

## 🐛 Отладка

### Telegram WebApp логи

```typescript
console.log(window.Telegram?.WebApp);
```

### Network requests

Откройте DevTools → Network для просмотра API запросов

### React Query DevTools

Раскомментируйте в `App.tsx`:

```typescript
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// В JSX
<ReactQueryDevtools initialIsOpen={false} />
```

## 📄 Лицензия

MIT

## 👥 Команда

Nutrio AI Team - 2025
# calgo
