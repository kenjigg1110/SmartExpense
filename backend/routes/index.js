import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './authRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import aiRoutes from './aiRoutes.js';
import { isAiConfigured } from '../services/geminiService.js';

const router = Router();

// GET /api/health -> útil para verificar que la API está viva (y para Render).
router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'conectada' : 'desconectada',
    ai: isAiConfigured() ? 'configurada' : 'no configurada',
  });
});

router.use('/auth', authRoutes);
router.use('/transactions', transactionRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/ai', aiRoutes);

export default router;
