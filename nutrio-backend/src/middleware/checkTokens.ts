import { Request, Response, NextFunction } from 'express';

/**
 * Проверка доступных токенов анализа для free-пользователей
 */
export async function checkAnalyzeTokens(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'User not authenticated',
      });
      return;
    }

    // TODO: Получить план пользователя из БД
    const userPlan = 'free'; // Мок для разработки
    // const userPlan = await getUserPlan(userId);

    // Для PRO и Trial - пропускаем проверку
    if (userPlan === 'pro_monthly' || userPlan === 'pro_yearly' || userPlan === 'trial') {
      console.log('✅ User has unlimited access:', userPlan);
      next();
      return;
    }

    // Для free - проверяем токены
    // TODO: Получить токены из Redis
    const tokensUsedToday = 0; // Мок
    const maxTokensPerDay = 2;

    console.log('📊 Analyze tokens:', {
      user_id: userId,
      used: tokensUsedToday,
      max: maxTokensPerDay,
    });

    if (tokensUsedToday >= maxTokensPerDay) {
      console.warn('⛔ Analyze limit reached for user:', userId);

      // Логируем событие
      // await logAnalyticsEvent({
      //   user_id: userId,
      //   event_name: 'limit_reached',
      // });

      res.status(403).json({
        error: 'Limit reached',
        message: 'Лимит анализов исчерпан. Активируйте триал или подписку.',
        code: 'ANALYZE_LIMIT_REACHED',
        analyses_used: tokensUsedToday,
        analyses_max: maxTokensPerDay,
      });
      return;
    }

    next();
  } catch (error) {
    console.error('❌ Error checking tokens:', error);
    next(error);
  }
}
