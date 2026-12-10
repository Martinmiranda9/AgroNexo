'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'motion/react';
import {
  MdOutlineAccountBalance,
  MdOutlineAgriculture,
  MdOutlineFolderOpen,
  MdOutlineChecklist,
  MdOutlineGrass,
  MdOutlineGroups,
  MdOutlineMap,
  MdOutlineSpaceDashboard,
} from 'react-icons/md';
import { farmSectionRoute, type FarmSection } from '@/shared/constants/routes';
import { Badge } from '@/ui/components/Badge';
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuLinkStyle,
  navigationMenuUnderlineListStyle,
  navigationMenuUnderlineRootStyle,
} from '@/ui/components/NavigationMenu';
import { FARM_SECTIONS } from '../../lib/farm-sections';

const SECTION_ICON: Record<FarmSection, ReactNode> = {
  summary: <MdOutlineSpaceDashboard aria-hidden />,
  workOrders: <MdOutlineChecklist aria-hidden />,
  lots: <MdOutlineMap aria-hidden />,
  plan: <MdOutlineGrass aria-hidden />,
  harvest: <MdOutlineAgriculture aria-hidden />,
  team: <MdOutlineGroups aria-hidden />,
  taxData: <MdOutlineAccountBalance aria-hidden />,
  taxDocuments: <MdOutlineFolderOpen aria-hidden />,
};

interface FarmSectionTabsProps {
  farmId: string;
  section: FarmSection;
  /** La campaña que vino en la URL: viaja a la solapa siguiente. */
  campaignParam: string | null;
  /** Órdenes y tareas sin terminar; es el único número de la fila, porque es lo único que pide acción. */
  openOrderCount?: number;
  /** Quien mira es el productor dueño o el contador: ve la solapa Datos fiscales. */
  showTaxData?: boolean;
}

/**
 * Solapas del espacio del campo: links con la raya pine en la activa (`aria-current="page"`). En celular la fila se
 * desliza de costado; al entrar, la activa se lleva a la vista para que no quede tapada.
 */
export default function FarmSectionTabs({
  farmId,
  section,
  campaignParam,
  openOrderCount,
  showTaxData = false,
}: FarmSectionTabsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const active = rootRef.current?.querySelector('[aria-current="page"]');
    active?.scrollIntoView({
      inline: 'nearest',
      block: 'nearest',
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [section, reducedMotion]);

  // Datos fiscales y Documentos solo para el productor y el contador; si ya está abierta (por ejemplo, en el error), se ve igual.
  const tabs = FARM_SECTIONS.filter(
    (tab) => !tab.taxOnly || showTaxData || tab.section === section
  );

  return (
    <div ref={rootRef}>
      <NavigationMenu aria-label="Secciones del campo" className={navigationMenuUnderlineRootStyle}>
        <NavigationMenuList className={navigationMenuUnderlineListStyle}>
          {tabs.map((tab) => (
            <NavigationMenuItem key={tab.section}>
              <NavigationMenuLink
                active={tab.section === section}
                render={<Link href={farmSectionRoute(farmId, tab.section, campaignParam)} />}
                className={navigationMenuLinkStyle()}
              >
                {SECTION_ICON[tab.section]}
                {tab.label}
                {tab.section === 'workOrders' && !!openOrderCount && (
                  <Badge className="tabular-nums">
                    {openOrderCount > 99 ? '99+' : openOrderCount}
                    <span className="sr-only"> sin terminar</span>
                  </Badge>
                )}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
}
