import { Router } from 'express';
import {
  createTransaction,
  deleteTransaction,
  getCategories,
  getTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/transactionController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect); // todas las rutas de movimientos son privadas

router.get('/categories', getCategories);
router.get('/', listTransactions);
router.post('/', createTransaction);
router.get('/:id', getTransaction);
router.put('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
