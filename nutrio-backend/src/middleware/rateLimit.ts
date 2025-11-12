import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

// Rate limit для анализа фото: 1 запрос каждые 5 секунд
export const rateLimitMiddleware = rateLimit({
  windowMs: 5000, // 5 секунд
  max: 1, // 1 запрос
  message: {
    error: 'Too many requests',
    message: 'Пожалуйста, подождите 5 секунд перед следующим анализом',
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Ключ по user_id
  keyGenerator: (req: Request) => {
    return req.user?.id?.toString() || req.ip || 'anonymous';
  },
  handler: (req: Request, res: Response) => {
    console.warn('⚠️  Rate limit exceeded:', {
      user_id: req.user?.id,
      ip: req.ip,
    });

    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Пожалуйста, подождите 5 секунд перед следующим анализом',
      retry_after: 5,
    });
  },
});

// Rate limit для API в целом: 100 запросов в минуту
export const globalRateLimitMiddleware = rateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 100,
  message: {
    error: 'Too many requests',
    message: 'Слишком много запросов. Попробуйте позже.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
