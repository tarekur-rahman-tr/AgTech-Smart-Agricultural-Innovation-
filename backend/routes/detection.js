import { Router } from 'express';
import { imageUpload } from '../middleware/upload.js';

const router = Router();

router.post('/', imageUpload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a leaf image first.' });
    const crop = String(req.body.crop || '');
    if (!crop) return res.status(400).json({ message: 'Please select a crop first.' });

    const form = new FormData();
    form.append('image', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || 'leaf-image');
    form.append('crop', crop);

    const baseUrl = (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
    const response = await fetch(`${baseUrl}/predict`, { method: 'POST', body: form });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(response.status).json({
        message: data.detail || data.message || 'AI detection service failed.'
      });
    }
    res.json(data);
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED' || error.code === 'ECONNREFUSED') {
      return res.status(503).json({ message: 'AI service is not running. Start the FastAPI service and try again.' });
    }
    next(error);
  }
});

export default router;
