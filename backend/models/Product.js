import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['crop', 'equipment'], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  quantity: { type: String, default: '', trim: true },
  district: { type: String, required: true, trim: true, index: true },
  price: { type: Number, required: true, min: 1 },
  image_url: { type: String, default: '' },
  image_public_id: { type: String, default: '' }
}, { timestamps: true });

export function serializeProduct(p) {
  return {
    id: String(p._id),
    type: p.type,
    title: p.title,
    quantity: p.quantity,
    district: p.district,
    price: p.price,
    image_url: p.image_url || '',
    seller: p.user?.name || '',
    seller_phone: p.user?.phone || '',
    createdAt: p.createdAt
  };
}

export default mongoose.model('Product', productSchema);
