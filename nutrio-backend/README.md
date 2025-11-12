# 🚀 Nutrio AI Backend

Node.js + Express API с интеграцией **Atlas Cloud GPT** для анализа фото блюд.

## ✨ Особенности

- ✅ **Atlas Cloud GPT-5** - анализ фото блюд
- ✅ **Telegram WebApp Auth** - HMAC-SHA256 верификация
- ✅ **Rate Limiting** - защита от спама
- ✅ **Express + TypeScript** - type-safe API
- ✅ **Middleware архитектура** - модульная структура

## 📦 Установка

### 1. Установите зависимости

```bash
npm install
```

### 2. Создайте .env файл

```bash
cp .env.example .env
```

Отредактируйте `.env`:

```env
# Atlas Cloud GPT API
ATLAS_API_URL=https://api.atlascloud.ai/v1/chat/completions
ATLAS_API_KEY=apikey-07612b8b33c8474db20c38565265a204

# Telegram
TELEGRAM_BOT_TOKEN=8267437106:AAE0nGXBdl9t3YpvGD4hnPWkcq_E3ALvkwE

# Server
PORT=3000
NODE_ENV=development

# CORS
ALLOWED_ORIGINS=http://localhost:3001
```

### 3. Запустите сервер

```bash
# Development mode с hot reload
npm run dev

# Production build
npm run build
npm start
```

Сервер запустится на `http://localhost:3000`

## 🧪 Тестирование API

### Health Check

```bash
curl http://localhost:3000/health
```

### Анализ фото (с моковой авторизацией)

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "X-Telegram-Init-Data: mock_init_data" \
  -F "image=@/path/to/food.jpg"
```

### AI рекомендация калорий

```bash
curl -X POST http://localhost:3000/api/ai/plan \
  -H "Content-Type: application/json" \
  -H "X-Telegram-Init-Data: mock_init_data" \
  -d '{
    "birth_date": "1990-01-01",
    "gender": "male",
    "height_cm": 180,
    "weight_kg": 80,
    "activity_level": "medium"
  }'
```

## 📁 Структура проекта

```
src/
├── server.ts                  # Express server
├── services/
│   └── atlasGPT.service.ts   # Atlas Cloud GPT интеграция
├── routes/
│   ├── analyze.routes.ts     # POST /api/analyze
│   ├── ai.routes.ts          # POST /api/ai/plan
│   └── stubs.routes.ts       # Заглушки других роутов
├── middleware/
│   ├── auth.ts               # Telegram initData верификация
│   ├── rateLimit.ts          # Rate limiting
│   ├── checkTokens.ts        # Проверка free лимитов
│   ├── errorHandler.ts       # Обработка ошибок
│   └── requestLogger.ts      # Логирование запросов
└── types/                    # TypeScript типы
```

## 🔌 API Endpoints

### Анализ фото

**POST /api/analyze**

Анализирует фото блюда с помощью Atlas GPT-5.

**Headers:**
- `X-Telegram-Init-Data`: Telegram initData (для авторизации)

**Body (multipart/form-data):**
- `image`: Image file (max 10 MB)

**Response:**
```json
{
  "dish_title": "Куриная грудка с рисом",
  "confidence": 85,
  "servings": 1,
  "weight_g": 350,
  "totals": {
    "kcal": 520,
    "protein_g": 45,
    "fat_g": 8,
    "carbs_g": 62
  },
  "items": [
    {
      "food_title": "Куриная грудка",
      "weight_g": 150,
      "kcal_per_100g": 165,
      "protein_per_100g": 31,
      "fat_per_100g": 3.6,
      "carbs_per_100g": 0
    },
    {
      "food_title": "Рис белый",
      "weight_g": 200,
      "kcal_per_100g": 130,
      "protein_per_100g": 2.7,
      "fat_per_100g": 0.3,
      "carbs_per_100g": 28.2
    }
  ]
}
```

**Errors:**
- `400` - No image provided
- `401` - Invalid Telegram initData
- `403` - Analyze limit reached (free plan)
- `413` - Image too large (max 10 MB)
- `422` - Failed to recognize dish
- `429` - Rate limit exceeded (1 req/5sec)
- `504` - Analysis timeout

### AI рекомендация

**POST /api/ai/plan**

Генерирует рекомендацию по калориям и БЖУ.

**Headers:**
- `X-Telegram-Init-Data`: Telegram initData

**Body:**
```json
{
  "birth_date": "1990-01-01",
  "gender": "male",
  "height_cm": 180,
  "weight_kg": 80,
  "activity_level": "medium",
  "goal": "поддержание веса"
}
```

**Response:**
```json
{
  "calories": 2200,
  "protein": 130,
  "fats": 70,
  "carbs": 250,
  "goal_type": "maintenance",
  "description": "Для поддержания текущего веса рекомендуется потреблять 2200 ккал в день."
}
```

## 🔒 Безопасность

### Telegram initData верификация

Каждый запрос проверяет `X-Telegram-Init-Data` header:

1. **HMAC-SHA256** проверка подписи
2. **TTL** проверка (24 часа)
3. **Извлечение user data** из верифицированных данных

### Rate Limiting

- **Analyze endpoint**: 1 запрос / 5 секунд на пользователя
- **Global API**: 100 запросов / минуту

### Free Plan Limits

- **2 анализа в день** для free-пользователей
- Безлимит для Trial (3 дня) и PRO

## 🤖 Atlas Cloud GPT Интеграция

### Промпт для анализа блюд

Сервис использует специальный промпт для точного распознавания:

```typescript
const systemPrompt = `
Ты — эксперт-нутрициолог. Анализируй фото блюда и возвращай 
ТОЛЬКО валидный JSON без markdown, комментариев или текста.

ПРАВИЛА:
1. confidence: 0-100 (процент уверенности)
2. Указывай реалистичные веса порций
3. Разбивай сложные блюда на ингредиенты (2-8 items)
4. Используй средние значения калорийности
5. Totals = сумма всех items
6. Возвращай ТОЛЬКО JSON
`;
```

### Оптимизация

- **Temperature: 0.3** - более точные результаты
- **Max tokens: 2048** - достаточно для JSON
- **Timeout: 20 сек** - с retry логикой
- **Image processing**: Сжатие до 1024x1024, JPEG 85%

## 📊 Мониторинг

### Логи

Все запросы логируются:

```
✅ POST /api/analyze 200 - 3542ms
📸 Analyzing image: { user_id: 1, size: 2456789 }
🔄 Processed image size: 245678
✅ Analysis completed in 3542ms
```

### Ошибки

```
❌ Analysis error: Timeout
⚠️  Rate limit exceeded: { user_id: 123 }
⛔ Analyze limit reached for user: 456
```

## 🚧 TODO (для полного MVP)

### Database (PostgreSQL)
- [ ] Схема БД (users, plans, meals, items, payments)
- [ ] Migrations
- [ ] Connection pool

### Redis
- [ ] Rate limiting storage
- [ ] User tokens cache
- [ ] Session management

### File Storage (S3/R2)
- [ ] Upload фото на S3
- [ ] Signed URLs
- [ ] Cleanup старых фото

### Payments
- [ ] Telegram Payments webhooks
- [ ] ЮКасса integration
- [ ] Subscription management

### Analytics
- [ ] Events logging в БД
- [ ] Dashboard метрик

## 🌐 Деплой

### Railway (Рекомендуется)

```bash
# Установите Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Environment Variables на Railway

Добавьте в настройках проекта:

```
ATLAS_API_KEY=apikey-...
TELEGRAM_BOT_TOKEN=...
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
```

### Docker (опционально)

```bash
# Build
docker build -t nutrio-backend .

# Run
docker run -p 3000:3000 --env-file .env nutrio-backend
```

## 🔧 Development

### Hot reload

```bash
npm run dev
```

Использует `tsx watch` - автоматический перезапуск при изменениях.

### Тестирование с frontend

1. Запустите backend: `npm run dev` (порт 3000)
2. Запустите frontend: `cd ../nutrio-frontend && npm run dev` (порт 3001)
3. Frontend будет делать запросы на `http://localhost:3000/api`

## 📝 Примеры использования

### Анализ фото с curl

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "X-Telegram-Init-Data: mock" \
  -F "image=@chicken-rice.jpg" \
  | jq .
```

### Анализ с fetch (JavaScript)

```javascript
const formData = new FormData();
formData.append('image', file);

const response = await fetch('http://localhost:3000/api/analyze', {
  method: 'POST',
  headers: {
    'X-Telegram-Init-Data': window.Telegram.WebApp.initData,
  },
  body: formData,
});

const result = await response.json();
console.log(result.dish_title, result.totals.kcal);
```

## 🆘 Troubleshooting

### Atlas GPT timeout

```
Error: Timeout: анализ занял слишком много времени
```

**Решение:**
- Уменьшите разрешение фото
- Проверьте интернет соединение
- Увеличьте timeout в `atlasGPT.service.ts`

### Invalid JSON response

```
Error: Failed to parse GPT response as JSON
```

**Решение:**
- Проверьте промпт в `atlasGPT.service.ts`
- Убедитесь что GPT возвращает только JSON
- Проверьте логи для debugging

### Rate limit errors

```
Error: Rate limit: слишком много запросов
```

**Решение:**
- Проверьте Atlas API лимиты
- Увеличьте plan на Atlas Cloud
- Добавьте retry логику

## 📚 Полезные ссылки

- [Atlas Cloud Docs](https://atlascloud.ai/docs)
- [Telegram WebApp API](https://core.telegram.org/bots/webapps)
- [Express.js Docs](https://expressjs.com/)

---

**Backend готов к работе! 🚀**

Запустите `npm run dev` и начинайте разработку.
