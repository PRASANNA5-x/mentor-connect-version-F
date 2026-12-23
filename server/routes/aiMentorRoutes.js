import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { chatWithAiMentor } from '../controllers/aiMentorController.js';

const router = express.Router();

router.post('/chat', protect, chatWithAiMentor);

export default router;
