import axios from 'axios';

const ATLAS_API_URL = process.env.ATLAS_API_URL || 'https://api.atlascloud.ai/v1/chat/completions';
const ATLAS_API_KEY = process.env.ATLAS_API_KEY || '';

interface AnalyzeResult {
  dish_title: string;
  confidence: number;
  servings: number;
  weight_g: number;
  totals: {
    kcal: number;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
  };
  items: {
    food_title: string;
    weight_g: number;
    kcal_per_100g: number;
    protein_per_100g: number;
    fat_per_100g: number;
    carbs_per_100g: number;
  }[];
}

export class AtlasGPTService {
  /**
   * Анализирует изображение блюда с помощью Atlas Cloud GPT
   */
  static async analyzeFood(imageBase64: string): Promise<AnalyzeResult> {
    const systemPrompt = `Ты — эксперт-нутрициолог. Анализируй фото блюда и возвращай ТОЛЬКО валидный JSON без markdown, комментариев или дополнительного текста.

ФОРМАТ ОТВЕТА (строгий JSON):
{
  "dish_title": "название блюда на русском",
  "confidence": 85,
  "servings": 1,
  "weight_g": 350,
  "totals": {
    "kcal": 520,
    "protein_g": 28,
    "fat_g": 18,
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
      "weight_g": 150,
      "kcal_per_100g": 130,
      "protein_per_100g": 2.7,
      "fat_per_100g": 0.3,
      "carbs_per_100g": 28.2
    }
  ]
}

ПРАВИЛА:
1. confidence: 0-100 (процент уверенности)
2. Указывай реалистичные веса порций
3. Разбивай сложные блюда на ингредиенты (минимум 2, максимум 8)
4. Используй средние значения калорийности для продуктов
5. Сумма weight_g items должна примерно равняться общему weight_g
6. Totals должны быть суммой всех items
7. Возвращай ТОЛЬКО JSON, без текста до и после
8. НЕ используй markdown (```json) - только чистый JSON`;

    const userPrompt = `Проанализируй это блюдо и верни JSON с калориями и составом. Помни: ТОЛЬКО JSON, никаких комментариев.`;

    try {
      const response = await axios.post(
        ATLAS_API_URL,
        {
          model: 'gpt-5',
          messages: [
            {
              role: 'system',
              content: systemPrompt,
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: userPrompt,
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:image/jpeg;base64,${imageBase64}`,
                  },
                },
              ],
            },
          ],
          max_tokens: 2048,
          temperature: 0.3, // Низкая температура для более точных результатов
          top_p: 0.9,
          top_k: 50,
          repetition_penalty: 1.1,
          stream: false,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: ATLAS_API_KEY,
          },
          timeout: 20000, // 20 секунд
        }
      );

      const content = response.data.choices[0]?.message?.content;
      
      if (!content) {
        throw new Error('Empty response from Atlas GPT');
      }

      // Очищаем ответ от возможного markdown
      let jsonString = content.trim();
      
      // Удаляем markdown блоки если есть
      jsonString = jsonString.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      // Удаляем текст до первой {
      const firstBrace = jsonString.indexOf('{');
      if (firstBrace > 0) {
        jsonString = jsonString.substring(firstBrace);
      }
      
      // Удаляем текст после последней }
      const lastBrace = jsonString.lastIndexOf('}');
      if (lastBrace !== -1 && lastBrace < jsonString.length - 1) {
        jsonString = jsonString.substring(0, lastBrace + 1);
      }

      // Парсим JSON
      const result: AnalyzeResult = JSON.parse(jsonString);

      // Валидация результата
      this.validateAnalyzeResult(result);

      console.log('✅ Atlas GPT Analysis successful:', {
        dish: result.dish_title,
        confidence: result.confidence,
        kcal: result.totals.kcal,
      });

      return result;
    } catch (error) {
      console.error('❌ Atlas GPT Analysis failed:', error);

      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') {
          throw new Error('Timeout: анализ занял слишком много времени');
        }
        if (error.response?.status === 429) {
          throw new Error('Rate limit: слишком много запросов');
        }
        if (error.response?.status === 401) {
          throw new Error('Invalid API key');
        }
      }

      if (error instanceof SyntaxError) {
        throw new Error('Failed to parse GPT response as JSON');
      }

      throw error;
    }
  }

  /**
   * Валидация результата анализа
   */
  private static validateAnalyzeResult(result: any): void {
    if (!result.dish_title || typeof result.dish_title !== 'string') {
      throw new Error('Invalid dish_title');
    }

    if (typeof result.confidence !== 'number' || result.confidence < 0 || result.confidence > 100) {
      throw new Error('Invalid confidence');
    }

    if (typeof result.servings !== 'number' || result.servings <= 0) {
      throw new Error('Invalid servings');
    }

    if (typeof result.weight_g !== 'number' || result.weight_g <= 0) {
      throw new Error('Invalid weight_g');
    }

    if (!result.totals || typeof result.totals !== 'object') {
      throw new Error('Invalid totals');
    }

    const requiredTotals = ['kcal', 'protein_g', 'fat_g', 'carbs_g'];
    for (const field of requiredTotals) {
      if (typeof result.totals[field] !== 'number' || result.totals[field] < 0) {
        throw new Error(`Invalid totals.${field}`);
      }
    }

    if (!Array.isArray(result.items) || result.items.length === 0) {
      throw new Error('Invalid items array');
    }

    for (const item of result.items) {
      if (!item.food_title || typeof item.food_title !== 'string') {
        throw new Error('Invalid item.food_title');
      }

      const requiredFields = ['weight_g', 'kcal_per_100g', 'protein_per_100g', 'fat_per_100g', 'carbs_per_100g'];
      for (const field of requiredFields) {
        if (typeof item[field] !== 'number' || item[field] < 0) {
          throw new Error(`Invalid item.${field}`);
        }
      }
    }
  }

  /**
   * Генерирует AI рекомендацию по калориям и БЖУ
   */
  static async getCalorieRecommendation(profile: {
    birth_date: string;
    gender: string;
    height_cm: number;
    weight_kg: number;
    activity_level: string;
    goal?: string;
  }): Promise<{
    calories: number;
    protein: number;
    fats: number;
    carbs: number;
    goal_type: string;
    description: string;
  }> {
    const systemPrompt = `Ты — профессиональный нутрициолог. Рассчитай дневную норму калорий и БЖУ на основе данных пользователя. Возвращай ТОЛЬКО валидный JSON.

ФОРМАТ ОТВЕТА:
{
  "calories": 2200,
  "protein": 130,
  "fats": 70,
  "carbs": 250,
  "goal_type": "maintenance",
  "description": "Для поддержания текущего веса рекомендуется потреблять 2200 ккал в день."
}

goal_type может быть: "weight_loss" | "maintenance" | "muscle_gain" | "bulk"`;

    const age = new Date().getFullYear() - new Date(profile.birth_date).getFullYear();

    const userPrompt = `Рассчитай норму для:
Возраст: ${age} лет
Пол: ${profile.gender === 'male' ? 'мужской' : 'женский'}
Рост: ${profile.height_cm} см
Вес: ${profile.weight_kg} кг
Активность: ${profile.activity_level}
Цель: ${profile.goal || 'поддержание веса'}

Верни ТОЛЬКО JSON.`;

    try {
      const response = await axios.post(
        ATLAS_API_URL,
        {
          model: 'gpt-5',
          messages: [
            {
              role: 'system',
              content: systemPrompt,
            },
            {
              role: 'user',
              content: userPrompt,
            },
          ],
          max_tokens: 1024,
          temperature: 0.3,
          top_p: 0.9,
          top_k: 50,
          repetition_penalty: 1.1,
          stream: false,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: ATLAS_API_KEY,
          },
          timeout: 15000,
        }
      );

      const content = response.data.choices[0]?.message?.content;
      
      if (!content) {
        throw new Error('Empty response from Atlas GPT');
      }

      // Очищаем от markdown
      let jsonString = content.trim();
      jsonString = jsonString.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      const firstBrace = jsonString.indexOf('{');
      if (firstBrace > 0) {
        jsonString = jsonString.substring(firstBrace);
      }
      
      const lastBrace = jsonString.lastIndexOf('}');
      if (lastBrace !== -1 && lastBrace < jsonString.length - 1) {
        jsonString = jsonString.substring(0, lastBrace + 1);
      }

      const result = JSON.parse(jsonString);

      console.log('✅ Atlas GPT Recommendation successful:', result);

      return result;
    } catch (error) {
      console.error('❌ Atlas GPT Recommendation failed:', error);
      throw error;
    }
  }
}
