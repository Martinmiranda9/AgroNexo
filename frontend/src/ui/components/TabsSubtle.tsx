'use client';

import * as React from 'react';
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '@/shared/utils/cn';

/*
 * Cashmere TabsSubtle (registro `cashmere/tabs-subtle`): pestañas con una raya debajo que se desliza hasta la
 * elegida. AgroNexo: la raya y el texto activo son pine (lo activo es pine, igual que las solapas del campo); tamaños de
 * Cashmere (14px) y `idPrefix` (el mismo en las pestañas y en sus paneles) para unirlos con `aria-controls`.
 */

interface TabsSubtleContextValue {
  value: string;
  onValueChange: (value: string) => void;
  layoutId: string;
  idPrefix?: string;
}

const TabsSubtleContext = React.createContext<TabsSubtleContextValue | null>(null);

function useTabsSubtle() {
  const ctx = React.useContext(TabsSubtleContext);
  if (!ctx) {
    throw new Error('TabsSubtleItem must be used inside <TabsSubtle>');
  }
  return ctx;
}

interface TabsSubtleProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  onValueChange: (value: string) => void;
  /** Prefijo de los ids: el mismo en `TabsSubtlePanel` une cada pestaña con su panel. */
  idPrefix?: string;
  children: React.ReactNode;
}

function TabsSubtle({
  value,
  onValueChange,
  idPrefix,
  children,
  className,
  ...props
}: TabsSubtleProps) {
  const layoutId = React.useId();

  return (
    <TabsSubtleContext.Provider value={{ value, onValueChange, layoutId, idPrefix }}>
      <div
        role="tablist"
        data-slot="tabs-subtle"
        className={cn('relative inline-flex items-center gap-0.5 select-none', className)}
        {...props}
      >
        {children}
      </div>
    </TabsSubtleContext.Provider>
  );
}

interface TabsSubtleItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  icon?: React.ReactNode;
}

function TabsSubtleItem({ value, icon, className, children, ...props }: TabsSubtleItemProps) {
  const { value: selected, onValueChange, layoutId, idPrefix } = useTabsSubtle();
  const isSelected = selected === value;

  return (
    <button
      type="button"
      role="tab"
      id={idPrefix && `${idPrefix}-tab-${value}`}
      aria-selected={isSelected}
      aria-controls={idPrefix && `${idPrefix}-panel-${value}`}
      tabIndex={isSelected ? 0 : -1}
      onClick={() => onValueChange(value)}
      className={cn(
        'relative z-10 inline-flex items-center gap-2 rounded-lg px-3 pt-1.5 pb-3 text-sm',
        'text-muted-foreground transition-colors duration-150',
        'hover:text-foreground focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
        isSelected && 'text-foreground',
        className
      )}
      {...props}
    >
      {isSelected && (
        <motion.span
          layoutId={layoutId}
          className="bg-foreground absolute inset-x-0 -bottom-px h-0.5 rounded-full"
          transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
        />
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="flex items-center gap-2 font-medium">{children}</span>
    </button>
  );
}

interface TabsSubtlePanelProps extends HTMLMotionProps<'div'> {
  value: string;
  activeValue: string;
  idPrefix?: string;
  children: React.ReactNode;
}

function TabsSubtlePanel({
  value,
  activeValue,
  idPrefix,
  children,
  className,
  ...props
}: TabsSubtlePanelProps) {
  const isSelected = value === activeValue;
  return (
    <AnimatePresence mode="wait" initial={false}>
      {isSelected && (
        <motion.div
          key={value}
          role="tabpanel"
          id={idPrefix && `${idPrefix}-panel-${value}`}
          aria-labelledby={idPrefix && `${idPrefix}-tab-${value}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.4, 0, 0.2, 1] }}
          className={cn('outline-none', className)}
          {...props}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { TabsSubtle, TabsSubtleItem, TabsSubtlePanel };
export type { TabsSubtleProps, TabsSubtleItemProps, TabsSubtlePanelProps };
