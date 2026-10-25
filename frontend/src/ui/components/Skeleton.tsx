// Cashmere Skeleton (registro `cashmere/skeleton`). AgroNexo suma `tone="canvas"`: un gris un paso más oscuro para
// los marcadores que van directo sobre el lienzo (sage-100), donde el `muted` del registro no se ve.
import { cn } from '@/shared/utils/cn';

function Skeleton({
  className,
  tone = 'default',
  ...props
}: React.ComponentProps<'div'> & { tone?: 'default' | 'canvas' }) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'animate-pulse rounded-lg',
        tone === 'canvas' ? 'bg-sage-200' : 'bg-muted',
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
