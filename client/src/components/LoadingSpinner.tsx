import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8 text-uplift-muted">
      <Loader2 className="h-7 w-7 animate-spin text-uplift-teal" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
