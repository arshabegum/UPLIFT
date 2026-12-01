import { Router } from 'express';
import {
  createDiaryEntry,
  deleteDiaryEntry,
  deleteDiaryImage,
  getDiaryEntry,
  listDiaryEntries,
  updateDiaryEntry,
} from '../controllers/diaryController';
import { requireAuth } from '../middleware/authMiddleware';
import { uploadDiaryImages } from '../middleware/uploadMiddleware';

const router = Router();
router.use(requireAuth);

router.get('/', listDiaryEntries);
router.get('/:id', getDiaryEntry);
router.post('/', uploadDiaryImages.array('images', 8), createDiaryEntry);
router.patch('/:id', uploadDiaryImages.array('images', 8), updateDiaryEntry);
router.delete('/:id', deleteDiaryEntry);
router.delete('/:id/images/:imageId', deleteDiaryImage);

export default router;
