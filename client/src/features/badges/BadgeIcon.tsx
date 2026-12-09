import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  Crown,
  Flame,
  GraduationCap,
  Lock,
  Medal,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { BadgeCategory, EmployeeBadgeStatus } from '../../types';

interface BadgeIconProps {
  icon: string;
  category: BadgeCategory;
  status: EmployeeBadgeStatus;
  size?: 'sm' | 'md' | 'lg';
}

const CATEGORY_GRADIENTS: Record<BadgeCategory, string> = {
  consistency: 'from-amber-500 to-orange-500 text-white shadow-amber-500/25',
  course_completion: 'from-blue-600 to-indigo-600 text-white shadow-blue-500/25',
  learning_activity: 'from-teal-500 to-emerald-600 text-white shadow-teal-500/25',
  monthly_achievement: 'from-teal-600 to-cyan-600 text-white shadow-teal-500/25',
};

const ICON_MAP = {
  Flame,
  GraduationCap,
  BookOpen,
  Award,
  Trophy,
  Zap,
  CheckSquare,
  Star,
  Sparkles,
  Target,
  Medal,
  CalendarCheck,
  Crown,
} as const;

export function BadgeEmblem({ icon, category, status, size = 'md' }: BadgeIconProps) {
  const IconComponent = ICON_MAP[icon as keyof typeof ICON_MAP] || Award;

  const boxSize =
    size === 'sm' ? 'h-10 w-10 rounded-xl' : size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-12 w-12 rounded-2xl';
  const iconSize = size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-7 w-7' : 'h-6 w-6';

  if (status === 'LOCKED') {
    return (
      <div
        className={`${boxSize} relative flex items-center justify-center bg-slate-100 border border-slate-200 text-slate-400 shrink-0`}
      >
        <IconComponent className={iconSize} />
        <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-white border border-slate-200 flex items-center justify-center">
          <Lock className="h-2.5 w-2.5 text-slate-400" />
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} relative flex items-center justify-center bg-gradient-to-br ${CATEGORY_GRADIENTS[category]} shadow-md shrink-0 ${
        status === 'UNCLAIMED' ? 'ring-2 ring-amber-400 ring-offset-2' : ''
      }`}
    >
      <IconComponent className={iconSize} />
    </div>
  );
}
