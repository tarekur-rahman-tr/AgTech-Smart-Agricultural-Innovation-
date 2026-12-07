import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Question from '../models/Question.js';
import Product from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { uploadImage, deleteImage } from '../config/cloudinary.js';

const router = Router();
router.use(requireAuth);

const editableFields = [
  'name', 'phone', 'division', 'district', 'upazila', 'union_name',
  'village', 'post_office', 'postal_code', 'address_details',
  'latitude', 'longitude', 'farm_name', 'farm_division', 'farm_district',
  'farm_upazila', 'farm_union', 'farm_village', 'farm_post_office',
  'farm_postal_code', 'farm_address_details', 'farm_latitude',
  'farm_longitude', 'farm_size', 'farm_size_unit', 'main_crops',
  'farming_experience'
];

router.get('/profile', (req, res) => res.json({ user: req.user.toSafeObject() }));

router.put('/profile', async (req, res, next) => {
  try {
    for (const field of editableFields) {
      if (Object.hasOwn(req.body, field)) req.user[field] = req.body[field];
    }
    await req.user.save();
    res.json({ user: req.user.toSafeObject() });
  } catch (error) {
    next(error);
  }
});

router.put('/profile/photo', imageUpload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a profile photo first.' });
    const uploaded = await uploadImage(req.file.buffer, 'agtech/profiles');
    const oldPublicId = req.user.image_public_id;
    req.user.image_url = uploaded.secure_url;
    req.user.image_public_id = uploaded.public_id;
    await req.user.save();
    if (oldPublicId) await deleteImage(oldPublicId).catch(() => {});
    res.json({ message: 'Profile photo updated.', image_url: req.user.image_url });
  } catch (error) {
    next(error);
  }
});

router.put('/password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Enter your current and new password.' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters.' });

    const user = await User.findById(req.user._id).select('+password_hash');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Your current password is incorrect.' });
    }
    user.password_hash = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

router.delete('/account', async (req, res, next) => {
  try {
    const userId = req.user._id;
    await Promise.all([
      Post.deleteMany({ user: userId }),
      Post.updateMany({ 'comments.user': userId }, { $pull: { comments: { user: userId } } }),
      Question.deleteMany({ user: userId }),
      Product.deleteMany({ user: userId }),
      User.findByIdAndDelete(userId)
    ]);
    res.json({ message: 'Account deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

export default router;
