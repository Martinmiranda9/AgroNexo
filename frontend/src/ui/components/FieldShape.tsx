import type { SVGProps } from 'react';
import { cn } from '@/shared/utils/cn';
import { fieldShapePoints, type ShapePoint } from '@/shared/utils/field-shape';

/** Caja de la miniatura: la misma proporción 2:1 de la franja de arriba de la card del campo. */
const WIDTH = 128;
const HEIGHT = 64;
/** Aire alrededor de la silueta, para que quede liviana dentro de la franja. */
const PADDING = 6;

const TONES = {
  /** Campo en uso: tinte verde campo con borde fino. */
  brand: 'fill-field-100 stroke-field-600',
  /** Campo archivado: salvia, sin marca. */
  muted: 'fill-sage-100 stroke-sage-400',
} as const;

interface FieldShapeProps extends Omit<SVGProps<SVGSVGElement>, 'points'> {
  /** Perímetro dibujado en el mapa (anillo cerrado o abierto). */
  points: ShapePoint[];
  tone?: keyof typeof TONES;
  /** Nombre para lectores de pantalla. */
  label?: string;
}

/**
 * Miniatura del perímetro de un campo (propio de AgroNexo): solo la silueta, sin mapa de fondo, para reconocer cada
 * campo de un vistazo. Sin un perímetro que forme un área no dibuja nada; el que la usa muestra su alternativa.
 */
export default function FieldShape({
  points,
  tone = 'brand',
  label = 'Perímetro del campo',
  className,
  ...props
}: FieldShapeProps) {
  const polygon = fieldShapePoints(points, WIDTH, HEIGHT, PADDING);
  if (!polygon) return null;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label={label}
      className={cn('shrink-0', className)}
      {...props}
    >
      <polygon
        points={polygon}
        className={TONES[tone]}
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Si el perímetro alcanza para dibujar la miniatura (para elegir la alternativa sin renderizar). */
export const hasFieldShape = (points: ShapePoint[] | undefined) =>
  !!points && fieldShapePoints(points, WIDTH, HEIGHT, PADDING) !== null;
