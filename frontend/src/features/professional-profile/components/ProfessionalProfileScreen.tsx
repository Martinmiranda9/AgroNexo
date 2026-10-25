'use client';

import { useId } from 'react';
import type { PublicProfessionalProfile } from '@/core/models/professional.model';
import { Card } from '@/ui/components/Card';
import EditProfileButton from './EditProfileButton';
import ProfessionalProfile from './ProfessionalProfile';

interface ProfessionalProfileScreenProps {
  profile: PublicProfessionalProfile;
}

/**
 * Página del perfil (`/professionals/{publicId}`): la misma ficha del diálogo, en una card a todo el ancho útil. El
 * dueño ve además "Editar perfil".
 */
export default function ProfessionalProfileScreen({ profile }: ProfessionalProfileScreenProps) {
  const titleId = useId();

  return (
    <main className="mx-auto w-full max-w-3xl pt-4 pb-10">
      <Card className="p-4 sm:p-6">
        <ProfessionalProfile
          profile={profile}
          titleId={titleId}
          headingAs="h1"
          actions={profile.isOwner ? <EditProfileButton /> : undefined}
        />
      </Card>
    </main>
  );
}
