import axios from 'axios';
import { config } from '../config/env.js';

const RECAPTCHA_ASSESSMENT_URL = `https://recaptchaenterprise.googleapis.com/v1/projects/${config.recaptcha.projectId}/assessments`;

export async function verifyRecaptchaToken(token, action) {
  if (!config.recaptcha.apiKey || !config.recaptcha.projectId) {
    console.error('[reCAPTCHA] Missing RECAPTCHA_ENTERPRISE_API_KEY or RECAPTCHA_PROJECT_ID.');
    return false;
  }

  try {
    const response = await axios.post(
      `${RECAPTCHA_ASSESSMENT_URL}?key=${encodeURIComponent(config.recaptcha.apiKey)}`,
      {
        event: {
          token,
          siteKey: config.recaptcha.siteKey,
          expectedAction: action,
        },
      },
      { timeout: 10000 }
    );

    const properties = response.data?.tokenProperties;
    const risk = response.data?.riskAnalysis;
    return properties?.valid === true && properties?.action === action && Number(risk?.score) >= 0.5;
  } catch (error) {
    console.error('[reCAPTCHA] Assessment failed:', error.response?.data?.error?.message || error.message);
    return false;
  }
}