'use client';

import {
  createContext,
  useContext,
  useState,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MdMoreVert, MdOutlineLock } from 'react-icons/md';
import type { Campaign } from '@/core/models/farm-dashboard.model';
import type { Workspace } from '@/core/models/farm.model';
import type { FarmSection } from '@/shared/constants/routes';
import { ActionBar, ActionBarSpacer } from '@/ui/components/ActionBar';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/DropdownMenu';
import { IconButton } from '@/ui/components/IconButton';
import { SectionHeader } from '@/ui/components/SectionHeader';
import { toast } from '@/ui/components/Toaster';
import { canSeeTaxData } from '../../lib/farm-sections';
import NewCampaignDrawer from '../dashboard/NewCampaignDrawer';
import CampaignSelect from './CampaignSelect';
import FarmDetailsPopover from './FarmDetailsPopover';
import FarmSectionTabs from './FarmSectionTabs';

/** Una acción del encabezado de la solapa: en escritorio es un botón; en celular va en la barra de abajo. */
export interface FrameAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

/** Una acción del marco como botón, con su ícono y su texto. */
function FrameActionButton({
  action,
  ...props
}: { action: FrameAction } & Omit<ComponentProps<typeof Button>, 'type' | 'onClick' | 'children'>) {
  return (
    <Button type="button" onClick={action.onClick} {...props}>
      {action.icon}
      {action.label}
    </Button>
  );
}

interface FarmWorkspaceContextValue {
  /** Abre el alta de campaña; `undefined` si quien mira no puede crearlas. */
  openNewCampaign?: () => void;
}

const FarmWorkspaceContext = createContext<FarmWorkspaceContextValue>({});

/** Lo que el marco del campo comparte con la solapa abierta (por ahora, el alta de campaña). */
export const useFarmWorkspace = () => useContext(FarmWorkspaceContext);

interface FarmWorkspaceFrameProps {
  workspace: Workspace;
  campaigns: Campaign[];
  selectedCampaignId: string | null;
  section: FarmSection;
  /** Solo en el Resumen: "Buenas tardes, Martín", chico arriba del nombre del campo. */
  greeting?: string;
  /** Avisos y ayuda del marco (los pasa la página): en escritorio van a la izquierda de las acciones. */
  toolbar?: ReactNode;
  /** La única acción principal de la solapa; sin ella, quien mira no tiene qué cargar acá. */
  primaryAction?: FrameAction;
  /** Como mucho una secundaria: outline en escritorio, en "Más acciones" en celular. */
  secondaryAction?: FrameAction;
  /** Órdenes y tareas sin terminar de la campaña; sin dato, la solapa no muestra el número. */
  openOrderCount?: number;
  children: ReactNode;
}

/**
 * Marco compartido de todas las solapas de un campo: el nombre del campo como título (igual en todas), la campaña
 * pegada al nombre, la localidad y "Datos del campo", la acción principal de la solapa y la fila de solapas como
 * links. La campaña elegida viaja en `?campaign=`, así que se mantiene al cambiar de solapa y el link se puede
 * compartir. Un campo archivado se ve completo, con un aviso y sin acciones.
 */
export default function FarmWorkspaceFrame({
  workspace,
  campaigns,
  selectedCampaignId,
  section,
  greeting,
  toolbar,
  primaryAction,
  secondaryAction,
  openOrderCount,
  children,
}: FarmWorkspaceFrameProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [switching, startSwitching] = useTransition();

  const isOwner = workspace.viewerRole === 'Owner';
  const archived = workspace.archivedAt !== null;
  const canManage = isOwner && !archived;
  // Solo la campaña que vino en la URL: sin ella, cada solapa muestra la misma que elige el backend.
  const campaignParam = searchParams.get('campaign');
  const place = [workspace.locality, workspace.province].filter(Boolean).join(', ');
  // Un campo archivado es de solo lectura para todos: ninguna acción, aunque la solapa la ofrezca.
  const primary = archived ? undefined : primaryAction;
  const secondary = archived ? undefined : secondaryAction;

  const selectCampaign = (campaignId: string) =>
    startSwitching(() =>
      router.push(`${pathname}?campaign=${encodeURIComponent(campaignId)}`, { scroll: false })
    );

  const openNewCampaign = canManage ? () => setCreatingCampaign(true) : undefined;

  return (
    <FarmWorkspaceContext.Provider value={{ openNewCampaign }}>
      <div className="flex flex-col gap-5 pt-4 pb-6 lg:pt-6 lg:pb-8">
        <SectionHeader
          as="h1"
          eyebrow={greeting}
          eyebrowTone="muted"
          className="sm:items-center"
          title={workspace.name}
          titleAside={
            <CampaignSelect
              campaigns={campaigns}
              selectedCampaignId={selectedCampaignId}
              onSelect={selectCampaign}
              pending={switching}
              onNewCampaign={openNewCampaign}
            />
          }
          description={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {!isOwner && (
                <>
                  <span>
                    Campo de{' '}
                    <strong className="text-foreground font-semibold">
                      {workspace.producerName}
                    </strong>
                  </span>
                  <span aria-hidden>·</span>
                </>
              )}
              {place && (
                <>
                  <span>{place}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <FarmDetailsPopover workspace={workspace} />
            </span>
          }
          actions={
            <>
              {toolbar && <div className="hidden items-center gap-2 lg:flex">{toolbar}</div>}
              {secondary && (
                <FrameActionButton action={secondary} variant="outline" className="max-lg:hidden" />
              )}
              {primary && <FrameActionButton action={primary} className="max-lg:hidden" />}
            </>
          }
        />

        {/* En celular la acción principal va abajo, al alcance del pulgar; en el DOM queda junto al encabezado. */}
        {primary && (
          <ActionBar>
            <FrameActionButton action={primary} size="lg" className="flex-1" />
            {secondary && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <IconButton
                      variant="surface"
                      shape="round"
                      className="size-12"
                      aria-label="Más acciones"
                    />
                  }
                >
                  <MdMoreVert aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" side="top" className="min-w-56">
                  <DropdownMenuItem onClick={secondary.onClick}>
                    {secondary.icon}
                    {secondary.label}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </ActionBar>
        )}

        {archived && (
          <Alert role="status">
            <MdOutlineLock aria-hidden />
            <AlertDescription>
              <strong className="text-foreground font-semibold">Este campo está archivado.</strong>{' '}
              Podés consultar todo lo que se cargó, pero no sumar ni cambiar datos.
            </AlertDescription>
          </Alert>
        )}

        <FarmSectionTabs
          farmId={workspace.farmId}
          section={section}
          campaignParam={campaignParam}
          openOrderCount={openOrderCount}
          showTaxData={canSeeTaxData(workspace)}
        />

        {children}

        {primary && <ActionBarSpacer />}
      </div>

      {isOwner && (
        <NewCampaignDrawer
          open={creatingCampaign}
          farmId={workspace.farmId}
          onClose={() => setCreatingCampaign(false)}
          onCreated={(created) => {
            setCreatingCampaign(false);
            toast.success(`Creaste la campaña ${created.name}`);
            selectCampaign(created.id);
            router.refresh();
          }}
        />
      )}
    </FarmWorkspaceContext.Provider>
  );
}
