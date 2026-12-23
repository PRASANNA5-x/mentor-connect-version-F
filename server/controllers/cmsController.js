import CmsContent from '../models/CmsContent.js';
import AuditLog from '../models/AuditLog.js';

async function getOrCreateCms() {
  let doc = await CmsContent.findOne({ key: 'global' });
  if (!doc) {
    doc = await CmsContent.create({ key: 'global' });
  }
  return doc;
}

// @desc    Get global CMS content
// @route   GET /api/cms
// @access  Public
export const getCmsContent = async (req, res) => {
  try {
    const doc = await getOrCreateCms();
    res.json({ success: true, data: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update global CMS content
// @route   PUT /api/cms
// @access  Admin
export const updateCmsContent = async (req, res) => {
  try {
    const doc = await getOrCreateCms();
    const {
      heroTitle,
      heroSubtitle,
      announcementEnabled,
      announcementText,
      announcementLink,
      featuredIndustries,
      faqs,
      guidelines,
    } = req.body || {};

    if (typeof heroTitle === 'string') doc.heroTitle = heroTitle.trim();
    if (typeof heroSubtitle === 'string') doc.heroSubtitle = heroSubtitle.trim();
    if (typeof announcementEnabled === 'boolean') doc.announcementEnabled = announcementEnabled;
    if (typeof announcementText === 'string') doc.announcementText = announcementText.trim();
    if (typeof announcementLink === 'string') doc.announcementLink = announcementLink.trim();
    if (Array.isArray(featuredIndustries)) doc.featuredIndustries = featuredIndustries;
    if (Array.isArray(faqs)) doc.faqs = faqs.filter((f) => f?.question && f?.answer);
    if (Array.isArray(guidelines)) doc.guidelines = guidelines.filter((g) => g?.title && g?.body);
    doc.updatedBy = req.user._id;

    await doc.save();

    await AuditLog.create({
      actorId: req.user._id,
      action: 'CMS_UPDATE',
      targetModel: 'CmsContent',
      targetId: doc._id,
      details: 'Updated platform CMS content & announcements',
    });

    res.json({ success: true, message: 'CMS content saved.', data: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
