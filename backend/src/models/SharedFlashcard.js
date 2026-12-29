import mongoose from 'mongoose';

const sharedFlashcardSchema = new mongoose.Schema({
  shareId: { type: String, required: true, unique: true },
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true });

export default mongoose.model('SharedFlashcard', sharedFlashcardSchema);
