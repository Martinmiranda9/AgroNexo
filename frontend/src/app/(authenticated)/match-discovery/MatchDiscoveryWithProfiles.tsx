'use client';

import type { ComponentProps } from 'react';
import { MatchDiscoveryScreen } from '@/features/match-discovery';
import { ViewProfileButton } from '@/features/professional-profile';

type MatchDiscoveryWithProfilesProps = Omit<
  ComponentProps<typeof MatchDiscoveryScreen>,
  'renderProfileAction'
>;

/**
 * Búsqueda con "Ver perfil" en la ficha de cada profesional. Los features no se importan entre sí, y la página (de
 * servidor) no puede pasarle una función a la pantalla (de cliente): se componen acá. Los profesionales de ejemplo no
 * tienen perfil, así que no muestran el botón.
 */
export default function MatchDiscoveryWithProfiles(props: MatchDiscoveryWithProfilesProps) {
  return (
    <MatchDiscoveryScreen
      {...props}
      renderProfileAction={({ recommendation: r }) =>
        r.professionalPublicId ? (
          <ViewProfileButton
            publicId={r.professionalPublicId}
            name={`${r.firstName} ${r.lastName}`.trim()}
            size="lg"
          />
        ) : null
      }
    />
  );
}
