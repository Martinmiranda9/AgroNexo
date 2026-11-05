'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'motion/react';
import {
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
  team: <MdOutlineGroups aria-hidden />,
};

interface FarmSectionTabsProps {
  farmId: string;
  section: FarmSection;
  /** La campaña que vino en la URL: viaja a la solapa siguiente. */
  campaignParam: string | null;
  /** Órdenes y tareas sin terminar; es el único número de la fila, porque es lo único que pide acción. */
  openOrderCount?: number;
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

  return (
    <div ref={rootRef}>
      <NavigationMenu aria-label="Secciones del campo" className={navigationMenuUnderlineRootStyle}>
        <NavigationMenuList className={navigationMenuUnderlineListStyle}>
          {FARM_SECTIONS.map((tab) => (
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
