import { ArrowUpRight } from 'lucide-react';

interface BrandLogoProps {
  collapsed?: boolean;
  dark?: boolean;
}

export function BrandLogo({ collapsed = false, dark = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="h-9 w-9 rounded-xl bg-uplift-teal flex items-center justify-center shadow-sm shrink-0">
        <ArrowUpRight className="h-5 w-5 text-white stroke-[2.5]" />
      </div>
      {!collapsed && (
        <div className="leading-tight">
          <span
            className={`text-lg font-bold tracking-tight ${
              dark ? 'text-white' : 'text-uplift-navy'
            }`}
          >
            UPLIFT
          </span>
          <span
            className={`block text-[10px] font-medium tracking-wider uppercase ${
              dark ? 'text-slate-300' : 'text-uplift-muted'
            }`}
          >
            Growth Platform
          </span>
        </div>
      )}
    </div>
  );
}
