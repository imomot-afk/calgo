#!/bin/bash

echo "🚀 Nutrio AI Frontend Setup"
echo "============================="
echo ""

# Проверяем наличие Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не установлен. Установите Node.js 18+ и попробуйте снова."
    exit 1
fi

echo "✅ Node.js $(node -v) найден"
echo ""

# Установка зависимостей
echo "📦 Установка зависимостей..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Ошибка установки зависимостей"
    exit 1
fi

echo "✅ Зависимости установлены"
echo ""

# Проверка .env файла
if [ ! -f .env ]; then
    echo "⚠️  Файл .env не найден. Создаю из примера..."
    cat > .env << EOL
VITE_API_URL=http://localhost:3000/api
VITE_TELEGRAM_BOT_TOKEN=8267437106:AAE0nGXBdl9t3YpvGD4hnPWkcq_E3ALvkwE
EOL
    echo "✅ Файл .env создан"
fi

echo ""
echo "✨ Setup завершён!"
echo ""
echo "Запустите приложение:"
echo "  npm run dev"
echo ""
echo "Для локальной разработки с Telegram используйте ngrok:"
echo "  npx ngrok http 3001"
echo ""
