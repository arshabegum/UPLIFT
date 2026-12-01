import { Quote, Sparkles } from 'lucide-react';
import { DailyMotivation } from '../../types';

interface MotivationBannerProps {
  employeeName: string;
  motivation: DailyMotivation;
}

export function MotivationBanner({ employeeName, motivation }: MotivationBannerProps) {
  const firstName = employeeName.split(' ')[0];

  return (
    <div className="bg-uplift-navy text-white rounded-2xl p-6 shadow-card relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-200 bg-white/10 px-3 py-1 rounded-full">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Daily Motivation • {motivation.dateKey}</span>
          </div>
          <h2 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight">
            Good to see you, {firstName}.
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Stay consistent with your learning streak and daily priorities.
          </p>
        </div>

        <div className="lg:max-w-xl bg-white/10 border border-white/15 rounded-xl p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <Quote className="h-5 w-5 text-uplift-teal-light shrink-0 mt-0.5" />
            <div>
              <p className="text-sm sm:text-base font-medium leading-relaxed text-white">
                &ldquo;{motivation.quote}&rdquo;
              </p>
              <p className="mt-2 text-xs font-medium text-teal-200">
                — {motivation.author || 'Unknown'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
