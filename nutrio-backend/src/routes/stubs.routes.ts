import { Router } from 'express';

// ======================
// AUTH ROUTES
// ======================
export const authRouter = Router();

authRouter.post('/telegram', async (req, res) => {
  res.json({ message: 'Telegram auth verified' });
});

// ======================
// USER ROUTES  
// ======================
export const userRouter = Router();

userRouter.get('/me', async (req, res) => {
  res.json({
    user: {
      id: 1,
      telegram_id: 123456789,
      first_name: 'Test User',
      profile_completed: false,
    },
    plan: {
      plan_type: 'free',
      expires_at: null,
    },
    tokens: {
      analyses_today: 0,
      analyses_remaining: 2,
    },
  });
});

userRouter.patch('/profile', async (req, res) => {
  res.json({ message: 'Profile updated' });
});

userRouter.patch('/goals', async (req, res) => {
  res.json({ message: 'Goals updated' });
});

userRouter.get('/daily-progress', async (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  res.json({
    date,
    eaten_kcal: 850,
    eaten_protein_g: 42,
    eaten_fat_g: 28,
    eaten_carbs_g: 95,
    goal_kcal: 2200,
    goal_protein_g: 130,
    goal_fat_g: 70,
    goal_carbs_g: 250,
    percent_complete: 39,
  });
});

// ======================
// MEALS ROUTES
// ======================
export const mealsRouter = Router();

mealsRouter.get('/', async (req, res) => {
  res.json([]);
});

mealsRouter.post('/', async (req, res) => {
  res.json({ id: 1, message: 'Meal created' });
});

mealsRouter.patch('/:id', async (req, res) => {
  res.json({ message: 'Meal updated' });
});

mealsRouter.delete('/:id', async (req, res) => {
  res.json({ message: 'Meal deleted' });
});

mealsRouter.post('/:id/undo', async (req, res) => {
  res.json({ message: 'Meal restored' });
});

// ======================
// PAYMENTS ROUTES
// ======================
export const paymentsRouter = Router();

paymentsRouter.post('/start', async (req, res) => {
  res.json({
    success: true,
    expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  });
});

paymentsRouter.post('/invoice', async (req, res) => {
  res.json({
    invoice_id: 'inv_123',
    invoice_link: 'https://t.me/$abc123',
    amount_rub: req.body.plan === 'yearly' ? 2799 : 349,
    plan_type: req.body.plan,
  });
});

paymentsRouter.post('/webhook/telegram', async (req, res) => {
  res.json({ success: true });
});

paymentsRouter.get('/status', async (req, res) => {
  res.json({
    plan_type: 'free',
    expires_at: null,
  });
});

// ======================
// ANALYTICS ROUTES
// ======================
export const analyticsRouter = Router();

analyticsRouter.post('/event', async (req, res) => {
  console.log('📊 Analytics event:', req.body);
  res.json({ success: true });
});
