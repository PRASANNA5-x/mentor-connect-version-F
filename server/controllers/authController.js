import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import axios from 'axios';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { uploadBufferToSupabase } from '../services/storageService.js';
import {
  normalizeOtpIdentifier,
  OtpError,
  requireVerifiedOtps,
} from '../services/otpService.js';

const SELF_SIGNUP_ROLES = new Set(['student', 'mentor', 'industry_coordinator']);

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET not defined in environment');
  }

  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
    issuer: 'smcp',
    audience: 'smcp-web',
  });
};

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  onboarding_completed: user.onboarding_completed || false,
});

const sendAuthError = (error, res) => {
  if (error instanceof OtpError) {
    return res.status(error.statusCode).json({ success: false, message: error.message });
  }

  return res.status(500).json({ success: false, message: 'Authentication request failed.' });
};

// @desc    Register a new user after both identifiers are verified
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, role, skills, interests, bio, availability, linkedinProfile } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPhone = normalizeOtpIdentifier(phone, 'phone');
    const requestedRole = role || 'student';

    if (!SELF_SIGNUP_ROLES.has(requestedRole)) {
      return res.status(400).json({ success: false, message: 'Invalid role for self-registration.' });
    }

    if (requestedRole === 'mentor') {
      if (!String(linkedinProfile || '').trim()) {
        return res.status(400).json({ success: false, message: 'LinkedIn profile link is required for mentors.' });
      }

      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Office ID card photo is required for mentors.' });
      }
    }

    await requireVerifiedOtps({ email: normalizedEmail, phone: normalizedPhone, purpose: 'signup' });

    const userExists = await User.findOne({ $or: [{ email: normalizedEmail }, { phone: normalizedPhone }] });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'An account already exists with this email or phone number.' });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role: requestedRole,
      isActive: false,
      skills: skills || [],
      interests: interests || [],
      bio: bio || '',
      availability: availability || [],
      linkedinProfile: requestedRole === 'mentor' ? String(linkedinProfile || '').trim() : '',
      officeIdCardUrl: '',
    });

    if (requestedRole === 'mentor' && req.file) {
      uploadBufferToSupabase({
        bucket: config.verificationBucket,
        file: req.file,
        folder: 'office-id-cards',
      })
        .then((uploadedOfficeId) => User.findByIdAndUpdate(user._id, {
          officeIdCardUrl: uploadedOfficeId?.publicUrl || '',
        }))
        .catch((uploadError) => {
          console.error('Office ID card upload failed after mentor signup:', uploadError.message);
        });
    }

    return res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: serializeUser(user),
    });
  } catch (error) {
    return sendAuthError(error, res);
  }
};

// @desc    Authenticate a user with email + password (and optional phone/OTP)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (phone && String(phone).trim()) {
      const normalizedPhone = normalizeOtpIdentifier(phone, 'phone');
      if (user.phone && user.phone !== normalizedPhone) {
        return res.status(401).json({ success: false, message: 'Invalid email, phone number, or password.' });
      }
    }

    return res.json({
      success: true,
      token: generateToken(user._id),
      user: serializeUser(user),
    });
  } catch (error) {
    return sendAuthError(error, res);
  }
};

// @desc    Get Google OAuth public config
// @route   GET /api/auth/google/config
// @access  Public
export const getGoogleAuthConfig = (req, res) => {
  res.json({
    success: true,
    configured: Boolean(config.google.clientSecret),
    hasClientId: Boolean(config.google.clientId),
    clientId: config.google.clientId || '',
  });
};

// @desc    Authenticate or register a user via Google OAuth (ID token or auth code)
// @route   POST /api/auth/google
// @access  Public
export const googleAuth = async (req, res) => {
  try {
    const { idToken, code, redirectUri, role } = req.body || {};
    let tokenPayload = null;

    if (idToken) {
      const verifyRes = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
        params: { id_token: idToken },
        timeout: 8000,
      });
      tokenPayload = verifyRes.data;
    } else if (code) {
      if (!config.google.clientId || !config.google.clientSecret) {
        return res.status(400).json({
          success: false,
          message: 'Google OAuth Client ID and Client Secret must be configured in server/.env.',
        });
      }
      const tokenRes = await axios.post(
        'https://oauth2.googleapis.com/token',
        {
          code,
          client_id: config.google.clientId,
          client_secret: config.google.clientSecret,
          redirect_uri: redirectUri || 'postmessage',
          grant_type: 'authorization_code',
        },
        { timeout: 8000 }
      );
      if (tokenRes.data?.id_token) {
        const verifyRes = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
          params: { id_token: tokenRes.data.id_token },
          timeout: 8000,
        });
        tokenPayload = verifyRes.data;
      }
    } else {
      return res.status(400).json({ success: false, message: 'Google credential or authorization code is required.' });
    }

    const email = String(tokenPayload?.email || '').trim().toLowerCase();
    if (!email || tokenPayload?.email_verified === 'false') {
      return res.status(401).json({ success: false, message: 'Unable to verify Google account email.' });
    }

    if (config.google.clientId && tokenPayload.aud && tokenPayload.aud !== config.google.clientId) {
      return res.status(401).json({ success: false, message: 'Google token audience mismatch.' });
    }

    let user = await User.findOne({ $or: [{ googleId: tokenPayload.sub }, { email }] });
    if (!user) {
      const requestedRole = SELF_SIGNUP_ROLES.has(role) ? role : 'student';
      user = await User.create({
        name: tokenPayload.name || email.split('@')[0],
        email,
        googleId: tokenPayload.sub,
        avatar: tokenPayload.picture || '',
        password: crypto.randomBytes(24).toString('hex'),
        role: requestedRole,
        isActive: requestedRole === 'student' || requestedRole === 'industry_coordinator',
        onboarding_completed: false,
      });
    } else if (!user.googleId && tokenPayload.sub) {
      user.googleId = tokenPayload.sub;
      if (!user.avatar && tokenPayload.picture) {
        user.avatar = tokenPayload.picture;
      }
      await user.save();
    }

    return res.json({
      success: true,
      token: generateToken(user._id),
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Google Auth error:', error?.response?.data || error.message);
    return res.status(401).json({
      success: false,
      message: error?.response?.data?.error_description || 'Google authentication failed.',
    });
  }
};

export const refreshToken = async (req, res) => {
  try {
    return res.status(200).json({ success: true, message: 'Refresh endpoint stubbed. Return standard JWT payloads here later!' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to refresh token.' });
  }
};
