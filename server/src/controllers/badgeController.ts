import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { ensureBadgeDefinitions } from '../config/badgeCatalog';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { BadgeDefinition } from '../models/BadgeDefinition';
import {
  claimEmployeeBadge,
  evaluateEmployeeBadges,
  getEmployeeBadgesOverview,
} from '../services/badgeService';

const claimBodySchema = z.object({
  achievementPeriod: z.string().trim().optional(),
});

export async function getBadgeDefinitions(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await ensureBadgeDefinitions();
    const definitions = await BadgeDefinition.find({ isActive: true }).sort({ sortOrder: 1 });
    res.json({ success: true, data: definitions });
  } catch (err) {
    next(err);
  }
}

export async function getBadgesOverview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getEmployeeBadgesOverview(req.employeeId!);
    res.json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
}

export async function getClaimedBadges(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getEmployeeBadgesOverview(req.employeeId!);
    res.json({ success: true, data: overview.claimedBadges });
  } catch (err) {
    next(err);
  }
}

export async function getUnclaimedBadges(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getEmployeeBadgesOverview(req.employeeId!);
    res.json({ success: true, data: overview.unclaimedBadges });
  } catch (err) {
    next(err);
  }
}

export async function getAchievementStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getEmployeeBadgesOverview(req.employeeId!);
    res.json({
      success: true,
      data: {
        stats: overview.stats,
        progress: overview.progress,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function checkBadgeEligibility(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { newlyUnlockedBadges } = await evaluateEmployeeBadges(req.employeeId!);
    const overview = await getEmployeeBadgesOverview(req.employeeId!);
    res.json({
      success: true,
      data: {
        newlyUnlockedBadges,
        ...overview,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function claimBadge(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsedBody = claimBodySchema.parse(req.body || {});
    const claimed = await claimEmployeeBadge(
      req.employeeId!,
      String(req.params.id),
      parsedBody.achievementPeriod
    );
    res.json({
      success: true,
      message: `Congratulations! You claimed the "${claimed.name}" achievement badge.`,
      data: claimed,
    });
  } catch (err) {
    next(err);
  }
}
