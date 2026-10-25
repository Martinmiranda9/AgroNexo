'use client';

import type { ReactNode } from 'react';
import {
  MdOutlineMap,
  MdOutlinePlace,
  MdOutlineSchedule,
  MdOutlineVerified,
  MdVerified,
} from 'react-icons/md';
import type { PublicProfessionalProfile } from '@/core/models/professional.model';
import { InitialsAvatar } from '@/ui/components/Avatar';
import { Badge } from '@/ui/components/Badge';
import { ProfileCover } from '@/ui/components/ProfileCover';
import { StatStrip, StatStripItem } from '@/ui/components/StatStrip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/Tabs';
import {
  basePlace,
  coverageLabel,
  coverToneOf,
  cropLabels,
  fullName,
  headlineOf,
  initialsOf,
  memberSinceLabel,
  requiresLicense,
  serviceLabels,
} from '../lib/profile-view';

interface ProfessionalProfileProps {
  profile: PublicProfessionalProfile;
  /** `id` del nombre: título accesible del diálogo o de la página. */
  titleId: string;
  /** `h1` en la página del perfil, `h2` dentro del diálogo. */
  headingAs?: 'h1' | 'h2';
  /** Acciones al lado del nombre (por ejemplo, "Editar perfil" para el dueño). */
  actions?: ReactNode;
}

/**
 * Perfil público del profesional: portada de su profesión con la imagen cuadrada, nombre con el tilde de verificado,
 * frase de presentación, cifras de confianza y dos pestañas (sobre él y su zona). Sin datos de contacto.
 */
export default function ProfessionalProfile({
  profile,
  titleId,
  headingAs: Heading = 'h2',
  actions,
}: ProfessionalProfileProps) {
  const name = fullName(profile);
  const specialties = [profile.specialty.trim(), ...serviceLabels(profile.services)].filter(
    Boolean
  );
  const crops = cropLabels(profile.crops);
  const place = basePlace(profile);
  const coverage = coverageLabel(profile);

  return (
    <article aria-labelledby={titleId} className="flex flex-col">
      <ProfileCover tone={coverToneOf(profile.role)}>
        <InitialsAvatar
          initials={initialsOf(profile)}
          size="xl"
          shape="square"
          className="ring-card ring-4"
        />
      </ProfileCover>

      <header className="mt-12 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading
            id={titleId}
            className="text-heading-md tracking-heading text-foreground flex items-center gap-2"
          >
            {name}
            {profile.isVerified && (
              <MdVerified
                className="text-success size-5 shrink-0"
                role="img"
                aria-label="Matrícula verificada"
              />
            )}
          </Heading>
          <p className="text-body-sm text-muted-foreground mt-1">{headlineOf(profile)}</p>
        </div>
        {actions}
      </header>

      <StatStrip className="mt-6">
        <StatStripItem label="En AgroNexo desde" value={memberSinceLabel(profile.memberSince)} />
        <StatStripItem
          label="Campos"
          value={profile.farmsWorkedCount}
          info="Campos distintos en los que trabajó con AgroNexo, incluidos los que ya terminó."
        />
        <StatStripItem label="Experiencia" value={profile.yearsExperience} unit="años" />
      </StatStrip>

      <Tabs defaultValue="about" className="mt-6">
        <TabsList>
          <TabsTrigger value="about">Sobre mí</TabsTrigger>
          <TabsTrigger value="zone">Zona de trabajo</TabsTrigger>
        </TabsList>

        <TabsContent value="about" className="flex flex-col gap-6 pt-3">
          <section className="flex flex-col gap-2">
            <h3 className="text-body text-foreground font-semibold">Presentación</h3>
            <p className="text-body-sm text-sage-800 max-w-[60ch]">
              {profile.bio ??
                (profile.isOwner
                  ? 'Todavía no escribiste tu presentación. Sumala desde Editar perfil.'
                  : `${profile.firstName} todavía no escribió su presentación.`)}
            </p>
          </section>

          {specialties.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-body text-foreground font-semibold">Especialidades</h3>
              <ul className="flex flex-wrap gap-2">
                {specialties.map((label) => (
                  <li key={label}>
                    <Badge variant="secondary">{label}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {crops.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-body text-foreground font-semibold">Cultivos que atiende</h3>
              <ul className="flex flex-wrap gap-2">
                {crops.map((label) => (
                  <li key={label}>
                    <Badge variant="secondary">{label}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {requiresLicense(profile.role) && (
            <section className="flex flex-col gap-2">
              <h3 className="text-body text-foreground font-semibold">Matrícula</h3>
              {profile.isVerified ? (
                <Badge variant="success">
                  <MdOutlineVerified data-icon="inline-start" aria-hidden />
                  Matrícula verificada
                </Badge>
              ) : (
                <Badge variant="warning">
                  <MdOutlineSchedule data-icon="inline-start" aria-hidden />
                  Matrícula sin verificar
                </Badge>
              )}
            </section>
          )}
        </TabsContent>

        <TabsContent value="zone" className="pt-3">
          <dl className="text-body-sm text-sage-800 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <MdOutlinePlace className="text-muted-foreground size-4 shrink-0" aria-hidden />
              <dt className="text-muted-foreground">Con base en</dt>
              <dd className="text-foreground font-medium">{place ?? 'Sin indicar'}</dd>
            </div>
            <div className="flex items-center gap-2">
              <MdOutlineMap className="text-muted-foreground size-4 shrink-0" aria-hidden />
              <dt className="sr-only">Alcance</dt>
              <dd className="text-foreground font-medium">{coverage ?? 'Zona sin indicar'}</dd>
            </div>
          </dl>
        </TabsContent>
      </Tabs>
    </article>
  );
}
