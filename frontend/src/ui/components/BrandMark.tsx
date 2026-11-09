import type { SVGProps } from 'react';
import { cn } from '@/shared/utils/cn';

/**
 * Isotipo AgroNexo «Brote»: dos hojas que nacen de un tallo, siempre sin fondo ni contenedor.
 * `variant` indica la superficie donde se apoya, no el color del logo:
 *  - light: fondo claro (blanco, sage-50) → tallo y hoja derecha field-700, hoja izquierda field-500.
 *  - dark: fondo pine u oscuro → tallo y hoja derecha blancos, hoja izquierda field-400.
 *  - monochrome: una sola tinta pine (impresión, sellos, un color).
 *  - inverse: una sola tinta blanca (sobre verde campo field-700 o sobre fotos).
 */
export type BrandMarkVariant = 'light' | 'dark' | 'monochrome' | 'inverse';

interface BrandMarkProps extends Omit<SVGProps<SVGSVGElement>, 'viewBox' | 'children'> {
  variant?: BrandMarkVariant;
}

type Palette = { stem: string; leafLeft: string; leafRight: string };

const PALETTE: Record<BrandMarkVariant, Palette> = {
  light: { stem: 'stroke-field-700', leafLeft: 'fill-field-500', leafRight: 'fill-field-700' },
  dark: { stem: 'stroke-white', leafLeft: 'fill-field-400', leafRight: 'fill-white' },
  monochrome: { stem: 'stroke-pine', leafLeft: 'fill-pine', leafRight: 'fill-pine' },
  inverse: { stem: 'stroke-white', leafLeft: 'fill-white', leafRight: 'fill-white' },
};

export default function BrandMark({
  variant = 'light',
  role,
  'aria-label': ariaLabel,
  className,
  ...props
}: BrandMarkProps) {
  const p = PALETTE[variant];
  const decorative = !ariaLabel;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={decorative ? undefined : (role ?? 'img')}
      aria-label={ariaLabel}
      aria-hidden={decorative || undefined}
      data-brand-mark={variant}
      className={cn('shrink-0', className)}
      {...props}
    >
      <path d="M50 92V52" className={p.stem} strokeWidth="7" strokeLinecap="round" />
      <path d="M50 58C46 36 30 24 10 26C10 46 26 60 50 58Z" className={p.leafLeft} />
      <path d="M50 50C54 28 70 14 92 14C92 38 76 52 50 50Z" className={p.leafRight} />
    </svg>
  );
}
