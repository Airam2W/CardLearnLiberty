import mongoose from 'mongoose';

const faceOptionsSchema = new mongoose.Schema({
  kind: { type: String, enum: ['text', 'image'], default: 'text' },
  image: { type: String, default: '' },
  language: { type: String, default: 'auto', maxlength: 35 },
  speak: { type: Boolean, default: false },
  bold: { type: Boolean, default: false },
  italic: { type: Boolean, default: false },
  underline: { type: Boolean, default: false },
  color: { type: String, default: '#263d59' },
}, { _id: false });

const cardSchema = new mongoose.Schema({
  front: { type: String, default: '', trim: true, maxlength: 2000 },
  back: { type: String, default: '', trim: true, maxlength: 2000 },
  frontOptions: { type: faceOptionsSchema, default: () => ({}) },
  backOptions: { type: faceOptionsSchema, default: () => ({}) },
  remembered: { type: Number, default: 0, min: 0 },
  practice: { type: Number, default: 0, min: 0 },
});

const studySettingsSchema = new mongoose.Schema({
  mix: { type: String, enum: ['random', 'smart', 'hard'], default: 'random' },
  hardBase: { type: String, enum: ['random', 'smart'], default: 'smart' },
  voice: { type: Boolean, default: false },
  controls: { type: String, enum: ['swipe', 'buttons'], default: 'buttons' },
  first: { type: String, enum: ['front', 'back'], default: 'front' },
  mascot: { type: String, enum: ['none'], default: 'none' },
}, { _id: false });

const setSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  color: { type: Number, required: true, min: 0, max: 3 },
  cards: { type: [cardSchema], required: true, default: [] },
  progress: { type: Number, default: 0, min: 0 },
  studySettings: { type: studySettingsSchema, default: () => ({}) },
});

const schoolCaseSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  sets: { type: [setSchema], default: [] },
}, { timestamps: true, optimisticConcurrency: true });

export default mongoose.model('SchoolCase', schoolCaseSchema);
