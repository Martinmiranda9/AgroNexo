import { cn } from '@/shared/utils/cn';
import type { BrandMarkVariant } from './BrandMark';

interface BrandWordmarkProps {
  /** Superficie donde se apoya; usa la misma combinación que el isotipo (`BrandMark`). */
  variant?: BrandMarkVariant;
  className?: string;
}

const COLOR: Record<BrandMarkVariant, string> = {
  light: 'text-pine',
  dark: 'text-white',
  monochrome: 'text-pine',
  inverse: 'text-white',
};

/** Nombre «AgroNexo» por separado del isotipo: «Agro» en 700 y «Nexo» en 500, Inter con tracking apretado. */
export default function BrandWordmark({ variant = 'light', className }: BrandWordmarkProps) {
  return (
    <span
      data-brand-wordmark={variant}
      className={cn('leading-tight font-bold tracking-[-0.03em]', COLOR[variant], className)}
    >
      Agro<span className="font-medium">Nexo</span>
    </span>
  );
}
