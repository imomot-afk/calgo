import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

// Расширяем Request type
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        telegram_id: number;
        first_name: string;
        username?: string;
      };
    }
  }
}

/**
 * Верификация Telegram initData
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyTelegramInitData(initData: string): TelegramUser | null {
  try {
    // Парсим query string
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    
    if (!hash) {
      return null;
    }

    // Удаляем hash из параметров
    params.delete('hash');

    // Сортируем параметры и создаём data-check-string
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    // Создаём secret key из bot token
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(BOT_TOKEN)
      .digest();

    // Вычисляем hash
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    // Проверяем hash
    if (calculatedHash !== hash) {
      console.error('❌ Invalid hash:', { calculated: calculatedHash, received: hash });
      return null;
    }

    // Проверяем TTL (24 часа)
    const authDate = params.get('auth_date');
    if (authDate) {
      const authTimestamp = parseInt(authDate, 10);
      const now = Math.floor(Date.now() / 1000);
      const maxAge = 24 * 60 * 60; // 24 часа

      if (now - authTimestamp > maxAge) {
        console.error('❌ initData expired:', {
          auth_date: authTimestamp,
          now,
          age: now - authTimestamp,
        });
        return null;
      }
    }

    // Извлекаем user data
    const userJson = params.get('user');
    if (!userJson) {
      return null;
    }

    const user: TelegramUser = JSON.parse(userJson);
    return user;
  } catch (error) {
    console.error('❌ Error verifying initData:', error);
    return null;
  }
}

/**
 * Auth middleware
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const initData = req.headers['x-telegram-init-data'] as string;

    if (!initData) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Missing Telegram initData',
      });
      return;
    }

    // Верифицируем initData
    const telegramUser = verifyTelegramInitData(initData);

    if (!telegramUser) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid Telegram initData',
      });
      return;
    }

    // TODO: Найти или создать пользователя в БД
    // const user = await findOrCreateUser(telegramUser);

    // Мокаем пользователя для разработки
    req.user = {
      id: 1,
      telegram_id: telegramUser.id,
      first_name: telegramUser.first_name,
      username: telegramUser.username,
    };

    console.log('✅ User authenticated:', {
      id: req.user.id,
      telegram_id: req.user.telegram_id,
      name: req.user.first_name,
    });

    next();
  } catch (error) {
    console.error('❌ Auth middleware error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication failed',
    });
  }
}
