import {
  OtpError,
  sendOtp as createAndSendOtp,
  verifyOtp as verifyStoredOtp,
} from '../services/otpService.js';

const handleOtpError = (error, res) => {
  if (error instanceof OtpError) {
    return res.status(error.statusCode).json({ success: false, message: error.message });
  }

  return res.status(503).json({ success: false, message: 'Unable to deliver the OTP. Please try again shortly.' });
};

export const sendOtp = async (req, res) => {
  try {
    const { identifier, type, purpose, recaptchaToken } = req.body;
    const result = await createAndSendOtp({ identifier, type, purpose, recaptchaToken });
    return res.status(200).json({
      success: true,
      message: `OTP sent to your ${type}.`,
      expiresInSeconds: result.expiresInSeconds,
    });
  } catch (error) {
    return handleOtpError(error, res);
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { identifier, type, purpose, otp, firebaseIdToken } = req.body;
    const result = await verifyStoredOtp({ identifier, type, purpose, otp, firebaseIdToken });
    return res.status(200).json({
      success: true,
      message: result.alreadyVerified ? 'OTP is already verified.' : 'OTP verified successfully.',
    });
  } catch (error) {
    return handleOtpError(error, res);
  }
};
