import { cn } from '@/lib/utils';

/** A K made of two bag straps, darker where they cross. Same drawing as app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="8 4 50 56" aria-hidden="true" className={cn('h-8 w-auto shrink-0', className)}>
      <path fill="#2036B6" d="M10 6h16v52H10z" />
      <path fill="#E61E34" d="M10 32 36 6h20L30 32l26 26H36z" />
      <path fill="#0D1444" d="M10 32 26 16v32z" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className="h-7" />
      <span className="display text-lg leading-none">KadaDispatch</span>
    </span>
  );
}
