import { useState, type ReactNode } from 'react';
import { MdErrorOutline, MdOutlineInfo, MdSearch } from 'react-icons/md';
import { ROUTES } from '@/shared/constants/routes';
import { Alert, AlertDescription, AlertTitle } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/ui/components/Empty';
import type { SearchError } from '../hooks/useMatchDiscovery';
import type { ResultView } from '../lib/build-results';
import BestMatch from './BestMatch';
import ResultItem from './ResultItem';
import ResultsSkeleton from './ResultsSkeleton';

interface ResultsSectionProps {
  results: ResultView[];
  selected: ResultView | null;
  /** `professionalId` de quienes ya recibieron una solicitud. */
  sentTo: ReadonlySet<string>;
  refreshing: boolean;
  error: SearchError | null;
  isSample: boolean;
  /** Dónde se buscó, para el estado vacío: "tu campo" o el lugar nombrado. */
  zoneLabel: string;
  /** Ya se está mostrando a todas las profesiones (no hay filtro que quitar). */
  allRoles: boolean;
  onSelect: (recommendationId: string) => void;
  onRequest: (result: ResultView) => void;
  onEdit: () => void;
  onRetry: () => void;
  onShowAllRoles: () => void;
  /** "Ver perfil" de un profesional (lo compone la página). */
  renderProfileAction?: (result: ResultView) => ReactNode;
}

const ERROR_COPY: Record<SearchError, { title: string; description: string }> = {
  unavailable: {
    title: 'No pudimos buscar profesionales',
    description: 'El servicio no respondió. Revisá tu conexión y probá de nuevo.',
  },
  forbidden: {
    title: 'Tu cuenta no puede buscar profesionales',
    description: 'La búsqueda es para cuentas de productor.',
  },
  unauthorized: {
    title: 'Tu sesión venció',
    description: 'Volvé a ingresar para seguir buscando.',
  },
};

/**
 * La mejor opción arriba y el resto en cards, cada una con "Solicitar" a mano. La ficha completa de un profesional
 * se abre en un panel aparte (lo maneja la pantalla).
 */
export default function ResultsSection({
  results,
  selected,
  sentTo,
  refreshing,
  error,
  isSample,
  zoneLabel,
  allRoles,
  onSelect,
  onRequest,
  onEdit,
  onRetry,
  onShowAllRoles,
  renderProfileAction,
}: ResultsSectionProps) {
  // El destacado es el primero hasta que el productor elija otro en "Alternativas".
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const featured =
    results.find((result) => result.recommendation.id === featuredId) ?? results[0] ?? null;
  const others = results.filter((result) => result !== featured);

  return (
    <section aria-labelledby="results-title" className="mt-8 flex flex-col gap-4">
      <h2 id="results-title" className="sr-only">
        Resultados
      </h2>

      {isSample && (
        <Alert role="note">
          <MdOutlineInfo aria-hidden />
          <AlertTitle>Profesionales de ejemplo</AlertTitle>
          <AlertDescription>
            Estás viendo datos ficticios porque el backend todavía no devolvió profesionales. Solo
            aparece en desarrollo.
          </AlertDescription>
        </Alert>
      )}

      {error ? (
        <Alert variant="destructive" role="alert">
          <MdErrorOutline aria-hidden />
          <AlertTitle>{ERROR_COPY[error].title}</AlertTitle>
          <AlertDescription>{ERROR_COPY[error].description}</AlertDescription>
          <div className="col-start-2 mt-3">
            {error === 'unauthorized' ? (
              <Button render={<a href={ROUTES.login} />} nativeButton={false} variant="outline">
                Ingresar de nuevo
              </Button>
            ) : (
              <Button type="button" variant="outline" onClick={onRetry}>
                Reintentar
              </Button>
            )}
          </div>
        </Alert>
      ) : (
        <>
          {/* La maqueta no muestra el total: se anuncia solo al lector de pantalla. */}
          <p aria-live="polite" className="sr-only">
            {results.length} {results.length === 1 ? 'profesional' : 'profesionales'}
          </p>

          {refreshing ? (
            <ResultsSkeleton />
          ) : results.length === 0 ? (
            <Card>
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <MdSearch aria-hidden />
                  </EmptyMedia>
                  <EmptyTitle>
                    Todavía no hay profesionales para esto cerca de {zoneLabel}
                  </EmptyTitle>
                  <EmptyDescription>
                    Probá con otra profesión, quitá algún tema o contalo de otra forma.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  {!allRoles && (
                    <Button type="button" size="lg" onClick={onShowAllRoles}>
                      Ver todas las profesiones
                    </Button>
                  )}
                  <Button type="button" variant="outline" size="lg" onClick={onEdit}>
                    Editar búsqueda
                  </Button>
                </EmptyContent>
              </Empty>
            </Card>
          ) : (
            <div className="flex flex-col gap-8">
              {featured && (
                <BestMatch
                  results={results}
                  featuredId={featured.recommendation.id}
                  sentTo={sentTo}
                  onFeaturedChange={setFeaturedId}
                  onSelect={onSelect}
                  onRequest={onRequest}
                  renderProfileAction={renderProfileAction}
                />
              )}

              {others.length > 0 && (
                <section aria-labelledby="others-title" className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <h3 id="others-title" className="text-foreground text-base font-semibold">
                      Otras opciones
                    </h3>
                    <span className="text-muted-foreground text-sm">
                      · primero las que mejor encajan
                    </span>
                  </div>
                  <ol className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-3 p-0">
                    {others.map((result) => (
                      <li key={result.recommendation.id}>
                        <ResultItem
                          result={result}
                          selected={selected?.recommendation.id === result.recommendation.id}
                          requested={sentTo.has(result.recommendation.professionalId)}
                          onSelect={() => onSelect(result.recommendation.id)}
                          onRequest={() => onRequest(result)}
                        />
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
