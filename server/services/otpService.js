import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import Otp from '../models/Otp.js';
import { sendOtpEmail } from './EmailService.js';
import { verifyFirebaseIdToken } from './firebaseAdminService.js';
import { verifyRecaptchaToken } from './recaptchaService.js';

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const SEND_WINDOW_MS = 10 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 3;
const MAX_VERIFICATION_ATTEMPTS = 5;

export class OtpError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const normalizeOtpIdentifier = (identifier, type) => {
  if (type === 'email') {
    return String(identifier || '').trim().toLowerCase();
  }

  const digits = String(identifier || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    throw new OtpError('Enter a valid phone number including country code.');
  }

  return `+${digits}`;
};

export const sendOtp = async ({ identifier, type, purpose, recaptchaToken }) => {
  if (!recaptchaToken || !(await verifyRecaptchaToken(recaptchaToken, type === 'email' ? 'EMAIL_OTP_SEND' : 'PHONE_OTP_SEND'))) {
    throw new OtpError('reCAPTCHA verification failed. Please try again.', 403);
  }

  if (type === 'phone') {
    return { expiresInSeconds: OTP_EXPIRY_MS };
  }

  const normalizedIdentifier = normalizeOtpIdentifier(identifier, type);
  const now = new Date();
  const cutoff = new Date(now.getTime() - SEND_WINDOW_MS);
  const [existingOtp, otpRecords] = await Promise.all([
    Otp.findOne({ identifier: normalizedIdentifier, purpose }),
    Otp.find({ identifier: normalizedIdentifier }),
  ]);
  const recentSends = otpRecords.flatMap((record) => record.sendHistory || []).filter((sentAt) => sentAt >= cutoff);
  const ownRecentSends = (existingOtp?.sendHistory || []).filter((sentAt) => sentAt >= cutoff);

  if (recentSends.length >= MAX_SENDS_PER_WINDOW) {
    throw new OtpError('Too many OTP requests. Please wait before requesting another code.', 429);
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashedOtp = type === 'email' ? await bcrypt.hash(otp, 12) : undefined;
  const delivered = await sendOtpEmail(normalizedIdentifier, otp, purpose);

  if (!delivered) {
    throw new OtpError('Unable to deliver the OTP. Please try again shortly.', 503);
  }

  await Otp.findOneAndUpdate(
    { identifier: normalizedIdentifier, purpose },
    {
      identifier: normalizedIdentifier,
      purpose,
      otp: hashedOtp,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      verified: false,
      sendHistory: [...ownRecentSends, now],
      verificationAttempts: 0,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
};

export const verifyOtp = async ({ identifier, type, purpose, otp, firebaseIdToken }) => {
  const normalizedIdentifier = normalizeOtpIdentifier(identifier, type);

  if (type === 'phone') {
    if (!firebaseIdToken) {
      throw new OtpError('Firebase phone verification is required.');
    }

    try {
      const decodedToken = await verifyFirebaseIdToken(firebaseIdToken);
      if (normalizeOtpIdentifier(decodedToken.phone_number, 'phone') !== normalizedIdentifier) {
        throw new OtpError('The verified phone number does not match this account.');
      }

      await Otp.findOneAndUpdate(
        { identifier: normalizedIdentifier, purpose },
        {
          identifier: normalizedIdentifier,
          purpose,
          otp: undefined,
          providerSessionId: decodedToken.uid,
          expiresAt: new Date(Math.min(decodedToken.exp * 1000, Date.now() + OTP_EXPIRY_MS)),
          verified: true,
          verificationAttempts: 0,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      return { alreadyVerified: false };
    } catch (error) {
      if (error instanceof OtpError) throw error;
      throw new OtpError('Firebase phone verification failed.');
    }
  }

  const otpRecord = await Otp.findOne({ identifier: normalizedIdentifier, purpose });

  if (!otpRecord) {
    throw new OtpError('OTP was not sent or has expired. Request a new code.');
  }

  if (type === 'email' && otpRecord.expiresAt <= new Date()) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new OtpError('OTP has expired. Request a new code.');
  }

  if (otpRecord.verified) {
    return { alreadyVerified: true };
  }

  if (otpRecord.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
    throw new OtpError('Too many incorrect OTP attempts. Request a new code.', 429);
  }

  const isValid = await bcrypt.compare(String(otp), otpRecord.otp);
  if (!isValid) {
    otpRecord.verificationAttempts += 1;
    await otpRecord.save();

    if (otpRecord.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new OtpError('Too many incorrect OTP attempts. Request a new code.', 429);
    }

    throw new OtpError('Incorrect OTP. Please try again.');
  }

  otpRecord.verified = true;
  await otpRecord.save();
  return { alreadyVerified: false };
};

export const requireVerifiedOtps = async ({ email, phone, purpose }) => {
  const now = new Date();
  const [emailOtp, phoneOtp] = await Promise.all([
    Otp.findOne({ identifier: normalizeOtpIdentifier(email, 'email'), purpose, verified: true, expiresAt: { $gt: now } }),
    Otp.findOne({ identifier: normalizeOtpIdentifier(phone, 'phone'), purpose, verified: true, expiresAt: { $gt: now } }),
  ]);

  if (!emailOtp) {
    throw new OtpError('Email OTP must be verified before continuing.');
  }

  if (!phoneOtp) {
    throw new OtpError('Phone OTP must be verified before continuing.');
  }
};
