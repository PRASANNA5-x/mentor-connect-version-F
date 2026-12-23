import express from 'express';
import { getCmsContent, updateCmsContent } from '../controllers/cmsController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getCmsContent);
router.put('/', protect, adminOnly, updateCmsContent);

export default router;
