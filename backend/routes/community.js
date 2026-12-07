import { Router } from 'express';
import Post, { serializePost } from '../models/Post.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate('user', 'name district')
      .populate('comments.user', 'name');
    res.json(posts.map(serializePost));
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { title, body } = req.body;
    if (!title?.trim() || !body?.trim()) return res.status(400).json({ message: 'Add a title and a message before posting.' });
    const post = await Post.create({ user: req.user._id, title, body });
    await post.populate('user', 'name district');
    res.status(201).json(serializePost(post));
  } catch (error) {
    next(error);
  }
});

router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Write a comment first.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    post.comments.push({ user: req.user._id, text });
    await post.save();
    await post.populate('user', 'name district');
    await post.populate('comments.user', 'name');
    res.status(201).json(serializePost(post));
  } catch (error) {
    next(error);
  }
});

export default router;
