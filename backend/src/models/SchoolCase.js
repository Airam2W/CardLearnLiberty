import mongoose from 'mongoose';

const cardSchema = new mongoose.Schema({
  front: { type: String, required: true, trim: true, maxlength: 2000 },
  back: { type: String, required: true, trim: true, maxlength: 2000 },
});

const setSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  color: { type: Number, required: true, min: 0, max: 3 },
  cards: { type: [cardSchema], required: true, default: [] },
  progress: { type: Number, default: 0, min: 0 },
});

const schoolCaseSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  sets: { type: [setSchema], default: [] },
}, { timestamps: true, optimisticConcurrency: true });

export default mongoose.model('SchoolCase', schoolCaseSchema);
