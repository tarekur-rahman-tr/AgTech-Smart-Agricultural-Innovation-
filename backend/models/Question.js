import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  question: { type: String, required: true, trim: true, maxlength: 5000 },
  answer: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'answered'], default: 'pending', index: true },
  answered_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

export function serializeQuestion(q) {
  return {
    id: String(q._id),
    question: q.question,
    answer: q.answer || '',
    status: q.status,
    agronomist: q.answered_by?.name || '',
    createdAt: q.createdAt
  };
}

export default mongoose.model('Question', questionSchema);
