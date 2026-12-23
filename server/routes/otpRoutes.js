import express from 'express';
import { check } from 'express-validator';
import { sendOtp, verifyOtp } from '../controllers/otpController.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();
const allowedTypes = ['email', 'phone'];
const allowedPurposes = ['signup', 'login'];

router.post(
  '/send',
  [
    check('identifier', 'Identifier is required').trim().notEmpty(),
    check('type', 'Type must be email or phone').isIn(allowedTypes),
    check('purpose', 'Purpose must be signup or login').isIn(allowedPurposes),
  ],
  validateRequest,
  sendOtp
);

router.post(
  '/verify',
  [
    check('identifier', 'Identifier is required').trim().notEmpty(),
    check('type', 'Type must be email or phone').isIn(allowedTypes),
    check('purpose', 'Purpose must be signup or login').isIn(allowedPurposes),
    check('otp', 'OTP must be exactly 6 digits').matches(/^\d{6}$/),
  ],
  validateRequest,
  verifyOtp
);

export default router;
