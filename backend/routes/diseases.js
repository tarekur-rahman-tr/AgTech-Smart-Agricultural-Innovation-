import { Router } from 'express';
import Disease from '../models/Disease.js';

const router = Router();
router.get('/', async (_req, res, next) => {
  try {
    const diseases = await Disease.find().sort({ name: 1 });
    res.json(diseases);
  } catch (error) {
    next(error);
  }
});

export default router;
