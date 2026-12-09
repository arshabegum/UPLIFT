import { Router } from 'express';
import {
  checkBadgeEligibility,
  claimBadge,
  getAchievementStats,
  getBadgeDefinitions,
  getBadgesOverview,
  getClaimedBadges,
  getUnclaimedBadges,
} from '../controllers/badgeController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();
router.use(requireAuth);

router.get('/definitions', getBadgeDefinitions);
router.get('/', getBadgesOverview);
router.get('/progress', getBadgesOverview);
router.get('/claimed', getClaimedBadges);
router.get('/unclaimed', getUnclaimedBadges);
router.get('/stats', getAchievementStats);
router.post('/check', checkBadgeEligibility);
router.post('/:id/claim', claimBadge);

export default router;
