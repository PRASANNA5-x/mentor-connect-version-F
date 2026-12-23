import mongoose from 'mongoose';

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { _id: true }
);

const guidelineSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    body: { type: String, required: true },
  },
  { _id: true }
);

const cmsContentSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    heroTitle: {
      type: String,
      default: 'Connect with Nashik Industry Mentors',
    },
    heroSubtitle: {
      type: String,
      default: 'Practical 1-on-1 guidance, local industry communities, and 24/7 AI career mentoring.',
    },
    announcementEnabled: {
      type: Boolean,
      default: true,
    },
    announcementText: {
      type: String,
      default: 'New: Try the 24/7 Gemini AI Industry Mentor alongside 80+ verified mentors across 8 fields.',
    },
    announcementLink: {
      type: String,
      default: '/ai-mentor',
    },
    featuredIndustries: {
      type: [String],
      default: ['Software', 'Agriculture', 'Mechanical', 'Design', 'Marketing', 'Finance', 'Healthcare', 'Civil'],
    },
    faqs: {
      type: [faqSchema],
      default: [
        {
          question: 'How do I book a session with a mentor?',
          answer: 'Browse mentors by field in Explore, open their profile, and schedule a meeting or start a message thread.',
        },
        {
          question: 'How does mentor verification work?',
          answer: 'Mentors submit their LinkedIn profile and office ID card during sign-up, which admins review before approval.',
        },
      ],
    },
    guidelines: {
      type: [guidelineSchema],
      default: [
        {
          title: 'Respectful & Prepared Conversations',
          body: 'Come to mentoring sessions with specific questions, a clear goal, and respect for your mentor’s time.',
        },
      ],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

const CmsContent = mongoose.model('CmsContent', cmsContentSchema);
export default CmsContent;
