import express from 'express';
import { check } from 'express-validator';
import { registerUser, loginUser, refreshToken, googleAuth, getGoogleAuthConfig } from '../controllers/authController.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post(
  '/register',
  upload.single('officeIdCard'),
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('phone', 'Please include a valid phone number with country code').matches(/^\+?[1-9]\d{9,14}$/),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
  ],
  validateRequest,
  registerUser
);

router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists(),
  ],
  validateRequest,
  loginUser
);

router.get('/google/config', getGoogleAuthConfig);
router.post('/google', googleAuth);
router.post('/refresh', refreshToken);

export default router;
