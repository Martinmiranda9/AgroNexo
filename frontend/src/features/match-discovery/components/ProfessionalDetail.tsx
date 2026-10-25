import type { ReactNode } from 'react';
import {
  MdArrowForward,
  MdOutlineCheckCircle,
  MdOutlineSchedule,
  MdOutlineVerified,
} from 'react-icons/md';
import { Alert, AlertDescription, AlertTitle } from '@/ui/components/Alert';
import { InitialsAvatar } from '@/ui/components/Avatar';
import { Badge } from '@/ui/components/Badge';
import { Button } from '@/ui/components/Button';
import { roleLabel } from '../config/catalog';
import { fullName, hasCapacity, initialsOf, type ResultView } from '../lib/build-results';
import FitBadge from './FitBadge';
import ProfessionalMeta from './ProfessionalMeta';
import ReasonList from './ReasonList';
import TrustNote from './TrustNote';

interface ProfessionalDetailProps {
  result: ResultView;
  /** Ya se envió una solicitud a este profesional. */
  requested: boolean;
  onRequest: () => void;
  /** "Ver perfil" del profesional, al lado de la acción principal (lo compone la página). */
  profileAction?: ReactNode;
}

/** `id` del nombre en la ficha: lo usan el panel de escritorio y el drawer de celular como título accesible. */
export const detailTitleId = (recommendationId: string) => `professional-${recommendationId}-name`;

/** Ficha del profesional seleccionado: quién es, por qué aparece, qué consultarle y el botón para solicitar el match. */
export default function ProfessionalDetail({
  result,
  requested,
  onRequest,
  profileAction,
}: ProfessionalDetailProps) {
  const { recommendation: r } = result;
  const available = hasCapacity(r);

  // Cuerpo con scroll propio y acción fija abajo: igual en el panel de escritorio y en el drawer de celular.
  return (
    <div className="flex max-h-[calc(100dvh-8rem)] min-h-0 flex-col">
      <div className="flex min-h-0 flex-col gap-6 overflow-y-auto p-5 sm:p-8">
        <header className="flex items-start gap-4">
          <InitialsAvatar initials={initialsOf(r)} size="lg" tone="solid" />
          <div className="min-w-0 flex-1">
            <p className="text-body-sm text-muted-foreground font-medium">{roleLabel(r.role)}</p>
            <h2
              id={detailTitleId(r.id)}
              className="text-heading-md tracking-heading text-foreground"
            >
              {fullName(r)}
            </h2>
          </div>
          <div className="hidden sm:block">
            <FitBadge fit={result.fit} />
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <span className="sm:hidden">
            <FitBadge fit={result.fit} />
          </span>
          {r.isVerified ? (
            <Badge variant="success">
              <MdOutlineVerified data-icon="inline-start" size={12} aria-hidden />
              Matrícula verificada
            </Badge>
          ) : (
            <Badge variant="warning">
              <MdOutlineSchedule data-icon="inline-start" size={12} aria-hidden />
              Matrícula sin verificar
            </Badge>
          )}
          <Badge variant="secondary">{r.specialty}</Badge>
        </div>

        <ProfessionalMeta result={result} />

        <section aria-labelledby={`why-${r.id}`} className="flex flex-col gap-4">
          <h3 id={`why-${r.id}`} className="text-body text-foreground font-semibold">
            Por qué aparece
          </h3>
          <p className="text-body-lg text-sage-800 max-w-[58ch]">{result.why}</p>
          <ReasonList checks={result.checks} missing={result.missing} />
        </section>
      </div>

      <div className="border-border flex shrink-0 flex-col gap-3 border-t px-5 py-4 sm:px-8 sm:py-5">
        {requested && profileAction}
        {requested ? (
          <Alert
            role="status"
            variant="success"
            className="border-border-strong border-dashed px-4 py-3"
          >
            <MdOutlineCheckCircle aria-hidden />
            <AlertTitle className="text-body-sm text-foreground font-semibold">
              Solicitud enviada
            </AlertTitle>
            <AlertDescription className="text-body-sm text-sage-800">
              Cuando {r.firstName} la acepte, el match queda activo. La seguís en Mis solicitudes.
            </AlertDescription>
          </Alert>
        ) : available ? (
          <>
            <div className="flex flex-wrap gap-3">
              {profileAction}
              <Button type="button" size="lg" onClick={onRequest}>
                Solicitar match
                <MdArrowForward data-icon="inline-end" size={16} aria-hidden />
              </Button>
            </div>
            <TrustNote firstName={r.firstName} />
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              {profileAction}
              <Button
                type="button"
                size="lg"
                disabled
                focusableWhenDisabled
                aria-describedby={`full-${r.id}`}
              >
                Solicitar match
              </Button>
            </div>
            <p id={`full-${r.id}`} className="text-body-sm text-muted-foreground">
              {r.firstName} no tiene lugar para clientes nuevos por ahora. Probá con otro
              profesional de la lista.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
