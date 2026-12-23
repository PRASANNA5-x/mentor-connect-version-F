import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from the token
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
      }

      if (!req.user.isActive && req.user.role !== 'admin') {
        const isReadOnlyRequest = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
        const isProfileCompletionRequest =
          (req.method === 'PUT' || req.method === 'PATCH') &&
          req.originalUrl.startsWith('/api/users/profile');

        if (!isReadOnlyRequest && !isProfileCompletionRequest) {
          return res.status(403).json({
            success: false,
            message: 'Your account is pending admin approval. You can browse the platform, but actions are disabled until approval.',
          });
        }
      }

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
};

export const mentorOnly = (req, res, next) => {
  if (req.user && req.user.role === 'mentor') {
    next();
  } else {
    return res.status(403).json({ success: false, message: 'Not authorized as a mentor' });
  }
};

export const coordinatorOnly = (req, res, next) => {
  if (req.user && req.user.role === 'industry_coordinator') {
    next();
  } else {
    return res.status(403).json({ success: false, message: 'Not authorized as an industry coordinator' });
  }
};

export const mentorOrCoordinatorOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'mentor' || req.user.role === 'industry_coordinator')) {
    next();
  } else {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({ success: false, message: 'Not authorized as an admin' });
  }
};
