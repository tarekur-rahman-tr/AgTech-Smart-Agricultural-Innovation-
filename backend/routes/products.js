import { Router } from 'express';
import Product, { serializeProduct } from '../models/Product.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { uploadImage } from '../config/cloudinary.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (['crop', 'equipment'].includes(req.query.type)) filter.type = req.query.type;
    if (req.query.district) filter.district = new RegExp(String(req.query.district).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) filter.price = { $lte: Number(req.query.maxPrice) };

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name phone');
    res.json(products.map(serializeProduct));
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, allowRoles('farmer', 'business'), imageUpload.single('image'), async (req, res, next) => {
  try {
    const { type, title, quantity = '', district, price } = req.body;
    if (!['crop', 'equipment'].includes(type)) return res.status(400).json({ message: 'Choose a valid product type.' });
    if (!title?.trim() || !district?.trim() || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ message: 'Enter a title, district and a valid price.' });
    }
    if (!req.file) return res.status(400).json({ message: 'Please select a product image.' });

    const uploaded = await uploadImage(req.file.buffer, 'agtech/products');
    const product = await Product.create({
      user: req.user._id, type, title, quantity, district,
      price: Number(price), image_url: uploaded.secure_url,
      image_public_id: uploaded.public_id
    });
    await product.populate('user', 'name phone');
    res.status(201).json(serializeProduct(product));
  } catch (error) {
    next(error);
  }
});

export default router;
