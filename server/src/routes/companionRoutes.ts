import { Router } from 'express';
import {
  createConversation,
  deleteConversation,
  getCompanionStatus,
  getConversationMessages,
  sendMessage,
  updateCompanionPreference,
} from '../controllers/companionController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();
router.use(requireAuth);

router.get('/status', getCompanionStatus);
router.patch('/preferences', updateCompanionPreference);
router.post('/conversations', createConversation);
router.get('/conversations/:id', getConversationMessages);
router.delete('/conversations/:id', deleteConversation);
router.post('/conversations/:id/messages', sendMessage);

export default router;
