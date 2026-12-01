import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getProfile,
  login,
  register,
  removeAvatar,
  resetPassword,
  updateProfile,
  uploadAvatar,
} from '../controllers/authController';
import { requireAuth } from '../middleware/authMiddleware';
import { uploadDiaryImages } from '../middleware/uploadMiddleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

router.get('/me', requireAuth, getProfile);
router.patch('/profile', requireAuth, updateProfile);
router.post('/avatar', requireAuth, uploadDiaryImages.single('avatar'), uploadAvatar);
router.delete('/avatar', requireAuth, removeAvatar);
router.patch('/change-password', requireAuth, changePassword);

export default router;
