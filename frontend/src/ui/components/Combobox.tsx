// Cashmere Combobox (registro `cashmere/combobox`). Cambian el import de `cn`, los íconos (Material en vez de Phosphor)
// y el Popover, que es el de Base UI del kit (`render` en vez de `asChild`, ancho del disparador con `--anchor-width`).
// AgroNexo suma `allowCustomValue`: con lo que se escribe y no está en la lista aparece "Usar «…»", para los campos de
// texto libre con sugerencias (por ejemplo, la variedad de un cultivo).
'use client';

import * as React from 'react';
import { MdCheck, MdUnfoldMore } from 'react-icons/md';
import { cn } from '@/shared/utils/cn';
import { formFieldBase, formFieldSingleLine } from './_shared';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from './Command';
import { Popover, PopoverContent, PopoverTrigger } from './Popover';

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  /** Permite elegir lo que se escribió aunque no esté entre las opciones. */
  allowCustomValue?: boolean;
  /** Texto de la opción con lo escrito: recibe lo escrito. */
  customValueLabel?: (value: string) => string;
  className?: string;
  disabled?: boolean;
  id?: string;
  'aria-describedby'?: string;
}

const Combobox = React.forwardRef<HTMLButtonElement, ComboboxProps>(
  (
    {
      options,
      value,
      onValueChange,
      placeholder = 'Elegí una opción…',
      searchPlaceholder = 'Buscar…',
      emptyMessage = 'Sin resultados.',
      allowCustomValue = false,
      customValueLabel = (typed) => `Usar «${typed}»`,
      className,
      disabled,
      id,
      'aria-describedby': describedBy,
    },
    ref
  ) => {
    const [open, setOpen] = React.useState(false);
    const [search, setSearch] = React.useState('');
    const listId = React.useId();
    const selected = options.find((option) => option.value === value);
    // Un valor escrito a mano que no está en la lista se muestra tal cual.
    const shownLabel = selected?.label ?? (allowCustomValue && value ? value : null);
    const typed = search.trim();
    const showCustom =
      allowCustomValue &&
      typed.length > 0 &&
      !options.some((option) => option.label.toLowerCase() === typed.toLowerCase());

    const choose = (next: string) => {
      onValueChange?.(next === value ? '' : next);
      setSearch('');
      setOpen(false);
    };

    return (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch('');
        }}
      >
        <PopoverTrigger
          ref={ref}
          disabled={disabled}
          // Base UI le pone al disparador su propio rol y aria-controls: van después para que quede un combobox.
          render={(props) => (
            <button
              {...props}
              id={id}
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-controls={listId}
              aria-describedby={describedBy}
              className={cn(
                formFieldBase,
                formFieldSingleLine,
                'items-center justify-between font-normal',
                className
              )}
            />
          )}
        >
          <span className={cn('truncate', !shownLabel && 'text-muted-foreground')}>
            {shownLabel ?? placeholder}
          </span>
          <MdUnfoldMore
            className="text-muted-foreground ml-2 h-4 w-4 shrink-0 opacity-70"
            aria-hidden
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--anchor-width) min-w-56 gap-0 p-0">
          <Command>
            <CommandInput
              placeholder={searchPlaceholder}
              value={search}
              onValueChange={setSearch}
            />
            <CommandList id={listId}>
              {!showCustom && <CommandEmpty>{emptyMessage}</CommandEmpty>}
              {showCustom && (
                <CommandGroup>
                  <CommandItem value={`__custom__${typed}`} onSelect={() => choose(typed)}>
                    {customValueLabel(typed)}
                  </CommandItem>
                </CommandGroup>
              )}
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[option.label]}
                    onSelect={() => choose(option.value)}
                  >
                    <MdCheck
                      className={cn(
                        'text-primary mr-2 h-4 w-4',
                        value === option.value ? 'opacity-100' : 'opacity-0'
                      )}
                      aria-hidden
                    />
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  }
);
Combobox.displayName = 'Combobox';

export { Combobox };
