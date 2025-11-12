import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { AtlasGPTService } from '../services/atlasGPT.service';
import { authMiddleware } from '../middleware/auth';
import { rateLimitMiddleware } from '../middleware/rateLimit';
import { checkAnalyzeTokens } from '../middleware/checkTokens';

const router = Router();

// Multer config для загрузки фото
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (req, file, cb) => {
    // Проверка типа файла
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  },
});

/**
 * POST /api/analyze
 * Анализ фото блюда с помощью Atlas GPT
 */
router.post(
  '/',
  authMiddleware, // Проверка Telegram initData
  rateLimitMiddleware, // Rate limit: 1 запрос/5 сек
  checkAnalyzeTokens, // Проверка доступных токенов (free limit)
  upload.single('image'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: 'No image provided',
          message: 'Please upload an image file',
        });
      }

      console.log('📸 Analyzing image:', {
        user_id: req.user?.id,
        size: req.file.size,
        mimetype: req.file.mimetype,
      });

      // Сжимаем и конвертируем изображение
      const processedImage = await sharp(req.file.buffer)
        .resize(1024, 1024, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: 85 })
        .toBuffer();

      // Конвертируем в base64
      const imageBase64 = processedImage.toString('base64');

      console.log('🔄 Processed image size:', processedImage.length);

      // Анализируем с помощью Atlas GPT
      const startTime = Date.now();
      const result = await AtlasGPTService.analyzeFood(imageBase64);
      const duration = Date.now() - startTime;

      console.log(`✅ Analysis completed in ${duration}ms`);

      // Логируем событие аналитики
      // await logAnalyticsEvent({
      //   user_id: req.user.id,
      //   event_name: 'analyze_ok',
      //   properties: {
      //     confidence: result.confidence,
      //     kcal: result.totals.kcal,
      //     duration_ms: duration,
      //   },
      // });

      // Декрементируем токены для free-пользователей
      // await decrementAnalyzeTokens(req.user.id);

      res.json(result);
    } catch (error) {
      console.error('❌ Analysis error:', error);

      // Логируем ошибку
      // await logAnalyticsEvent({
      //   user_id: req.user?.id,
      //   event_name: 'analyze_error',
      //   properties: {
      //     error: error instanceof Error ? error.message : 'Unknown error',
      //   },
      // });

      if (error instanceof Error) {
        if (error.message.includes('Timeout')) {
          return res.status(504).json({
            error: 'Analysis timeout',
            message: 'Анализ занял слишком много времени. Попробуйте другое фото.',
          });
        }

        if (error.message.includes('Rate limit')) {
          return res.status(429).json({
            error: 'Rate limit exceeded',
            message: 'Слишком много запросов. Подождите немного.',
          });
        }

        if (error.message.includes('Invalid')) {
          return res.status(422).json({
            error: 'Invalid response',
            message: 'Не удалось распознать блюдо. Попробуйте другое фото.',
          });
        }
      }

      next(error);
    }
  }
);

/**
 * GET /api/analyze/tokens
 * Проверить доступные токены анализа
 */
router.get('/tokens', authMiddleware, async (req, res, next) => {
  try {
    // TODO: Получить из Redis или DB
    const tokens = {
      analyses_today: 0,
      analyses_remaining: 2,
      last_reset_date: new Date().toISOString().split('T')[0],
    };

    res.json(tokens);
  } catch (error) {
    next(error);
  }
});

export { router as analyzeRouter };
