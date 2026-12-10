// Código oficial: Cashmere `tabs-base` (Base UI Tabs). Cambia el import de `cn` y la forma: pastilla con el activo en pine.
'use client';

import * as React from 'react';
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';

import { cn } from '@/shared/utils/cn';

// Base UI className can be a state function; the wrappers feed it to cn(), so
// narrow it to a plain string (same treatment as the other ported files).
type WithClassName<P> = Omit<P, 'className'> & { className?: string };

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<HTMLDivElement, WithClassName<TabsPrimitive.List.Props>>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-0.5 rounded-full p-1',
        'bg-card text-muted-foreground border-border border',
        '[box-shadow:var(--shadow-inset)]',
        className
      )}
      {...props}
    />
  )
);
TabsList.displayName = 'TabsList';

const TabsTrigger = React.forwardRef<HTMLButtonElement, WithClassName<TabsPrimitive.Tab.Props>>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.Tab
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap',
        'transition-[background-color,color,box-shadow] duration-150',
        'focus-visible:ring-ring/40 focus-visible:ring-2 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
        'text-muted-foreground hover:bg-accent hover:text-foreground',
        // AgroNexo: lo activo es pine, igual que el `ToggleGroup` (una sola pastilla de selección en toda la app).
        'data-active:bg-pine data-active:text-sage-50 data-active:hover:bg-pine/90 data-active:[box-shadow:var(--shadow-primary)]',
        className
      )}
      {...props}
    />
  )
);
TabsTrigger.displayName = 'TabsTrigger';

const TabsContent = React.forwardRef<HTMLDivElement, WithClassName<TabsPrimitive.Panel.Props>>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.Panel
      ref={ref}
      className={cn(
        'focus-visible:ring-ring/40 mt-3 focus-visible:ring-2 focus-visible:outline-none',
        className
      )}
      {...props}
    />
  )
);
TabsContent.displayName = 'TabsContent';

export { Tabs, TabsList, TabsTrigger, TabsContent };
