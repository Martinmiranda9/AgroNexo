import type { FarmSection } from '@/shared/constants/routes';

/** Las solapas del espacio del campo, en orden. Cada módulo nuevo suma la suya acá. */
export const FARM_SECTIONS: { section: FarmSection; label: string; loadingLabel: string }[] = [
  { section: 'summary', label: 'Resumen', loadingLabel: 'el resumen del campo' },
  { section: 'workOrders', label: 'Órdenes', loadingLabel: 'las órdenes del campo' },
  { section: 'lots', label: 'Lotes', loadingLabel: 'los lotes del campo' },
  { section: 'plan', label: 'Campaña', loadingLabel: 'la campaña del campo' },
  { section: 'team', label: 'Equipo', loadingLabel: 'el equipo del campo' },
];

/** "los lotes del campo": para la carga y el error de una solapa. */
export const farmSectionSubject = (section: FarmSection): string =>
  FARM_SECTIONS.find((s) => s.section === section)?.loadingLabel ?? 'el campo';
