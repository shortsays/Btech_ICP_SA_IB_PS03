import mongoose from 'mongoose';

const keyStatSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, 'userId is required'],
      trim: true,
    },
    key: {
      type: String,
      required: [true, 'key is required'],
      maxlength: 8,
    },
    presses: {
      type: Number,
      default: 0,
      min: 0,
    },
    errors: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    versionKey: false,
    suppressReservedKeysWarning: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  },
);

keyStatSchema.index({ userId: 1, key: 1 }, { unique: true });

export const KeyStat = mongoose.models.KeyStat || mongoose.model('KeyStat', keyStatSchema);
export default KeyStat;
