import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      trim: true,
    },
    purpose: {
      type: String,
      enum: ['signup', 'login'],
      required: true,
    },
    otp: {
      type: String,
      required: false,
    },
    providerSessionId: {
      type: String,
      required: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    verified: {
      type: Boolean,
      default: false,
    },
    sendHistory: {
      type: [Date],
      default: [],
    },
    verificationAttempts: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

otpSchema.index({ identifier: 1, purpose: 1 }, { unique: true });

const Otp = mongoose.model('Otp', otpSchema);

export default Otp;
