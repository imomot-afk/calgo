import { Router } from 'express';
import { z } from 'zod';
import { AtlasGPTService } from '../services/atlasGPT.service';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Валидация входных данных
const profileSchema = z.object({
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['male', 'female', 'other']),
  height_cm: z.number().min(120).max(230),
  weight_kg: z.number().min(35).max(300),
  activity_level: z.enum(['low', 'medium', 'high']),
  goal: z.string().optional(),
});

/**
 * POST /api/ai/plan
 * Получить AI рекомендацию по калориям и БЖУ
 */
router.post('/plan', authMiddleware, async (req, res, next) => {
  try {
    // Валидация
    const validatedData = profileSchema.parse(req.body);

    console.log('🤖 Generating AI recommendation for:', {
      user_id: req.user?.id,
      age: new Date().getFullYear() - new Date(validatedData.birth_date).getFullYear(),
      gender: validatedData.gender,
    });

    // Генерируем рекомендацию через Atlas GPT
    const startTime = Date.now();
    const recommendation = await AtlasGPTService.getCalorieRecommendation(validatedData);
    const duration = Date.now() - startTime;

    console.log(`✅ AI recommendation generated in ${duration}ms:`, {
      calories: recommendation.calories,
      goal: recommendation.goal_type,
    });

    // Логируем событие
    // await logAnalyticsEvent({
    //   user_id: req.user.id,
    //   event_name: 'ai_plan_ok',
    //   properties: {
    //     calories: recommendation.calories,
    //     goal_type: recommendation.goal_type,
    //     duration_ms: duration,
    //   },
    // });

    res.json(recommendation);
  } catch (error) {
    console.error('❌ AI recommendation error:', error);

    // Логируем ошибку
    // await logAnalyticsEvent({
    //   user_id: req.user?.id,
    //   event_name: 'ai_plan_fail',
    //   properties: {
    //     error: error instanceof Error ? error.message : 'Unknown error',
    //   },
    // });

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Неверные данные профиля',
        details: error.errors,
      });
    }

    next(error);
  }
});

export { router as aiRouter };
