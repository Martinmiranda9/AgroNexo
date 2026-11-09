import Link from 'next/link';
import BrandMark from './BrandMark';
import BrandWordmark from './BrandWordmark';

type BrandLogoVariant = 'light' | 'dark';

interface BrandLogoProps {
  /** Superficie donde se apoya: light = fondo claro, dark = fondo pine u oscuro. */
  variant?: BrandLogoVariant;
  /** En celular queda solo el isotipo (el nombre sigue para el lector de pantalla). */
  compactOnMobile?: boolean;
  /** Bajada chica debajo del nombre (en el sidebar: el espacio del usuario). */
  caption?: string;
}

const CAPTION: Record<BrandLogoVariant, string> = {
  light: 'text-muted-foreground',
  dark: 'text-sage-50/70',
};

/**
 * Logo horizontal: isotipo «Brote» sin fondo + nombre, sin contenedor ni borde; siempre enlaza al inicio.
 * Dentro del sidebar colapsado queda solo el isotipo.
 */
export default function BrandLogo({
  variant = 'light',
  compactOnMobile = false,
  caption,
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="AgroNexo — Inicio"
      className="focus-visible:ring-ring/50 flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-3"
    >
      <BrandMark variant={variant} className="h-9 w-9" />
      <span
        className={`flex min-w-0 flex-col group-data-[collapsed=true]/sidebar:sr-only ${compactOnMobile ? 'max-sm:sr-only' : ''}`}
      >
        <BrandWordmark variant={variant} className="text-body-lg" />
        {caption && <span className={`text-caption truncate ${CAPTION[variant]}`}>{caption}</span>}
      </span>
    </Link>
  );
}
