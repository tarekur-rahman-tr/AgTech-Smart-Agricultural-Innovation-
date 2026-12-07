import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password_hash: { type: String, required: true, select: false },
  phone: { type: String, trim: true, default: '' },
  role: { type: String, enum: ['farmer', 'agronomist', 'business', 'admin'], default: 'farmer' },
  image_url: { type: String, default: '' },
  image_public_id: { type: String, default: '' },

  // Home address
  division: { type: String, default: '' },
  district: { type: String, default: '' },
  upazila: { type: String, default: '' },
  union_name: { type: String, default: '' },
  village: { type: String, default: '' },
  post_office: { type: String, default: '' },
  postal_code: { type: String, default: '' },
  address_details: { type: String, default: '' },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },

  // Farm location and details
  farm_name: { type: String, default: '' },
  farm_division: { type: String, default: '' },
  farm_district: { type: String, default: '' },
  farm_upazila: { type: String, default: '' },
  farm_union: { type: String, default: '' },
  farm_village: { type: String, default: '' },
  farm_post_office: { type: String, default: '' },
  farm_postal_code: { type: String, default: '' },
  farm_address_details: { type: String, default: '' },
  farm_latitude: { type: Number, default: null },
  farm_longitude: { type: Number, default: null },
  farm_size: { type: mongoose.Schema.Types.Mixed, default: '' },
  farm_size_unit: { type: String, default: '' },
  main_crops: { type: String, default: '' },
  farming_experience: { type: mongoose.Schema.Types.Mixed, default: '' }
}, { timestamps: true });

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password_hash);
};

userSchema.methods.toSafeObject = function () {
  const value = this.toObject();
  delete value.password_hash;
  value.id = String(value._id);
  delete value._id;
  delete value.__v;
  return value;
};

userSchema.index({ role: 1, district: 1 });

export default mongoose.model('User', userSchema);
