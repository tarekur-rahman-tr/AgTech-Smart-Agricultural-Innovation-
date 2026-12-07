import mongoose from 'mongoose';

const diseaseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  crop: { type: String, required: true, trim: true },
  symptoms: { type: String, required: true },
  treatment: { type: String, required: true }
}, { timestamps: true });

diseaseSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

export default mongoose.model('Disease', diseaseSchema);
