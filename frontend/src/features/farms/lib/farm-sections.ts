import type { Workspace } from '@/core/models/farm.model';
import type { FarmSection } from '@/shared/constants/routes';

interface FarmSectionTab {
  section: FarmSection;
  label: string;
  loadingLabel: string;
  /** Solo la ven el productor dueño y el contador del equipo (datos fiscales). */
  taxOnly?: boolean;
}

/** Las solapas del espacio del campo, en orden. Cada módulo nuevo suma la suya acá. */
export const FARM_SECTIONS: FarmSectionTab[] = [
  { section: 'summary', label: 'Resumen', loadingLabel: 'el resumen del campo' },
  { section: 'workOrders', label: 'Órdenes', loadingLabel: 'las órdenes del campo' },
  { section: 'lots', label: 'Lotes', loadingLabel: 'los lotes del campo' },
  { section: 'plan', label: 'Campaña', loadingLabel: 'la campaña del campo' },
  { section: 'harvest', label: 'Cosecha', loadingLabel: 'la cosecha del campo' },
  { section: 'team', label: 'Equipo', loadingLabel: 'el equipo del campo' },
  {
    section: 'taxData',
    label: 'Datos fiscales',
    loadingLabel: 'los datos fiscales del campo',
    taxOnly: true,
  },
  {
    section: 'taxDocuments',
    label: 'Documentos',
    loadingLabel: 'los documentos del campo',
    taxOnly: true,
  },
];

/** Ve y carga los datos fiscales: el productor dueño o el contador del equipo (la misma regla que el backend). */
export function canSeeTaxData(workspace: Workspace): boolean {
  if (workspace.viewerRole === 'Owner') return true;
  return workspace.members.some(
    (member) => member.id === workspace.myMemberId && member.role === 'Accountant'
  );
}

/** "los lotes del campo": para la carga y el error de una solapa. */
export const farmSectionSubject = (section: FarmSection): string =>
  FARM_SECTIONS.find((s) => s.section === section)?.loadingLabel ?? 'el campo';
