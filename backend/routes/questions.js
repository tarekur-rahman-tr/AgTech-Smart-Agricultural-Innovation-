import { Router } from 'express';
import Question, { serializeQuestion } from '../models/Question.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (_req, res, next) => {
  try {
    const questions = await Question.find()
      .sort({ createdAt: -1 })
      .populate('answered_by', 'name');
    res.json(questions.map(serializeQuestion));
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const questionText = String(req.body.question || '').trim();
    if (questionText.length < 10) return res.status(400).json({ message: 'Describe your problem in at least 10 characters.' });
    const question = await Question.create({ user: req.user._id, question: questionText });
    res.status(201).json(serializeQuestion(question));
  } catch (error) {
    next(error);
  }
});

// Agronomists can answer questions; this endpoint is ready for an expert dashboard later.
router.patch('/:id/answer', requireAuth, allowRoles('agronomist'), async (req, res, next) => {
  try {
    const answer = String(req.body.answer || '').trim();
    if (!answer) return res.status(400).json({ message: 'Answer cannot be empty.' });
    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { answer, status: 'answered', answered_by: req.user._id },
      { new: true, runValidators: true }
    ).populate('answered_by', 'name');
    if (!question) return res.status(404).json({ message: 'Question not found.' });
    res.json(serializeQuestion(question));
  } catch (error) {
    next(error);
  }
});

export default router;
