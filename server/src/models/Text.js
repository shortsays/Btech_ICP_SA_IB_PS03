import mongoose from 'mongoose';
import { TEXT_MODES } from './Result.js';

export const TEXT_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
export const TEXT_STATUSES = ['PENDING', 'ACTIVE', 'DISABLED'];

const textSchema = new mongoose.Schema(
  {
    body: {
      type: String,
      required: [true, 'Text body is required'],
      trim: true,
      minlength: [80, 'Text must be at least 80 characters'],
      maxlength: [400, 'Text cannot exceed 400 characters'],
    },
    mode: {
      type: String,
      enum: TEXT_MODES,
      required: true,
    },
    source: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Community',
    },
    length: {
      type: Number,
      required: true,
      min: 80,
      max: 400,
    },
    difficulty: {
      type: String,
      enum: TEXT_DIFFICULTIES,
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: TEXT_STATUSES,
      default: 'PENDING',
    },
    submittedBy: {
      type: String,
      default: null,
    },
    timesRaced: {
      type: Number,
      default: 0,
      min: 0,
    },
    topRun: {
      userId: { type: String, default: null },
      wpm: { type: Number, default: 0 },
      raceId: { type: String, default: null },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

textSchema.index({ mode: 1, status: 1 });
textSchema.index({ status: 1, createdAt: -1 });

export const Text = mongoose.models.Text || mongoose.model('Text', textSchema);
export default Text;
