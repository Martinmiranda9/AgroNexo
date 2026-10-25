import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/utils/cn';

/*
 * Portada de un perfil: franja con el degradado difuminado de la profesión (tokens `--cover-*` de globals.css). Es
 * decorativa: la imagen del perfil va encima, como hija, y se apoya sobre el borde de abajo.
 */
const profileCoverVariants = cva('relative h-28 w-full rounded-xl sm:h-32', {
  variants: {
    tone: {
      agronomist: 'bg-(image:--cover-agronomist)',
      accountant: 'bg-(image:--cover-accountant)',
      lawyer: 'bg-(image:--cover-lawyer)',
      investor: 'bg-(image:--cover-investor)',
      neutral: 'bg-(image:--cover-neutral)',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type ProfileCoverTone = NonNullable<VariantProps<typeof profileCoverVariants>['tone']>;

export interface ProfileCoverProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof profileCoverVariants> {}

function ProfileCover({ className, tone, children, ...props }: ProfileCoverProps) {
  return (
    <div
      data-slot="profile-cover"
      className={cn(profileCoverVariants({ tone }), className)}
      {...props}
    >
      {/* La imagen del perfil sobresale la mitad de su alto por debajo de la portada. */}
      {children && (
        <div className="absolute bottom-0 left-4 translate-y-1/2 sm:left-6">{children}</div>
      )}
    </div>
  );
}

export { ProfileCover, profileCoverVariants };
