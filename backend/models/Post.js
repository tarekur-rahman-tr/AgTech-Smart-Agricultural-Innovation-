import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: 2000 }
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  body: { type: String, required: true, trim: true, maxlength: 10000 },
  comments: [commentSchema]
}, { timestamps: true });

export function serializePost(post) {
  const p = post.toObject ? post.toObject() : post;
  return {
    id: String(p._id),
    title: p.title,
    body: p.body,
    author: p.user?.name || 'AgTech member',
    district: p.user?.district || '',
    createdAt: p.createdAt,
    comments: (p.comments || []).map((c) => ({
      id: String(c._id),
      author: c.user?.name || 'AgTech member',
      text: c.text,
      createdAt: c.createdAt
    }))
  };
}

export default mongoose.model('Post', postSchema);
