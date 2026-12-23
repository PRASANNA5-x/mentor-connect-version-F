import axios from 'axios';
import { config } from '../config/env.js';

const GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash'];

function buildLocalMentorFallback(message, industry) {
  const lower = message.toLowerCase();
  const field = industry || 'Software';

  if (lower.includes('interview')) {
    return [
      `Here is a focused ${field} interview preparation plan:`,
      `• Core fundamentals: Review the 5 most common concepts and real-world workflows used by ${field} teams in Nashik.`,
      `• Project walkthrough: Prepare a 2-minute STAR story for 2 projects—explain the problem, your trade-offs, and measurable outcomes.`,
      `• Practical round: Practice solving 1–2 realistic case/technical problems out loud each day for a week.`,
      `• Next step: Book a mock interview with one of our ${field} mentors in the Explore tab.`,
    ].join('\n');
  }

  if (lower.includes('roadmap') || lower.includes('90-day') || lower.includes('career')) {
    return [
      `90-Day ${field} Career Roadmap:`,
      `• Days 1–30 (Foundations): Master core tools and terminology used in ${field}, and study 3 local company job descriptions.`,
      `• Days 31–60 (Build): Complete 2 portfolio-ready projects solving practical regional or industry problems.`,
      `• Days 61–90 (Connect & Apply): Get your portfolio reviewed by a ${field} mentor on MentorConnect, join the ${field} community, and apply to internships.`,
    ].join('\n');
  }

  if (lower.includes('internship') || lower.includes('skill')) {
    return [
      `To land your first ${field} internship:`,
      `• Focus on 3–4 core practical skills listed by Nashik employers rather than spreading across 10 tools.`,
      `• Publish 1–2 documented projects (with clear problem statements and results) you can demo in 3 minutes.`,
      `• Reach out to verified ${field} mentors in the Explore directory for portfolio feedback and referral advice.`,
    ].join('\n');
  }

  return [
    `${field} Mentor Guidance:`,
    `• Clarify your immediate 30-day goal (skill building, portfolio review, or interview prep).`,
    `• Focus on hands-on proof of work—one well-documented project beats a long list of certificates.`,
    `• Connect with one of our 10 verified ${field} mentors in Explore for 1-on-1 feedback tailored to your background.`,
  ].join('\n');
}

export const chatWithAiMentor = async (req, res) => {
  try {
    const { message, industry = 'General', history = [] } = req.body || {};
    const cleanMessage = String(message || '').trim();

    if (!cleanMessage) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    if (!config.geminiApiKey) {
      return res.json({
        success: true,
        data: {
          reply: buildLocalMentorFallback(cleanMessage, industry),
          industry,
          fallback: true,
        },
      });
    }

    const systemPrompt = [
      'You are MentorConnect AI, a practical career and industry mentor for students and professionals in Nashik and across India.',
      `Current focus field: ${industry}.`,
      'Give concise, actionable, structured advice (bullet points, concrete skills, local industry context, next steps).',
      'Avoid fluff. Encourage connecting with human mentors on MentorConnect when hands-on review or networking helps.',
    ].join(' ');

    const contents = [
      ...(Array.isArray(history)
        ? history.slice(-10).map((item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(item.content || '') }],
          }))
        : []),
      { role: 'user', parts: [{ text: cleanMessage }] },
    ];

    let replyText = '';
    let lastError = null;

    for (const model of GEMINI_MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
        const response = await axios.post(
          url,
          {
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 900,
            },
          },
          { timeout: 20000 }
        );

        replyText =
          response.data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text)
            .filter(Boolean)
            .join('\n') || '';

        if (replyText) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!replyText) {
      const apiMsg = lastError?.response?.data?.error?.message || lastError?.message || 'Unable to reach Gemini AI.';
      console.warn('[AI Mentor] Gemini unavailable, serving local fallback:', apiMsg);
      return res.json({
        success: true,
        data: {
          reply: `${buildLocalMentorFallback(cleanMessage, industry)}\n\n(Note: Live Gemini API returned "${apiMsg}" — add credits or a fresh GEMINI_API_KEY in server/.env for live AI responses.)`,
          industry,
          fallback: true,
        },
      });
    }

    return res.json({
      success: true,
      data: {
        reply: replyText,
        industry,
      },
    });
  } catch (error) {
    console.error('AI Mentor error:', error.message);
    return res.status(500).json({ success: false, message: 'AI Mentor request failed.' });
  }
};
