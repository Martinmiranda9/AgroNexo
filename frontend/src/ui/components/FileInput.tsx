'use client';

import * as React from 'react';
import { MdOutlineFileUpload } from 'react-icons/md';
import { cn } from '@/shared/utils/cn';

/*
 * Cashmere FileInput (registro `cashmere/file-input`): zona punteada que abre el selector de archivos y muestra el
 * nombre del elegido. AgroNexo: ícono Material y textos por defecto en español. El `onChange` del usuario se llama
 * después de guardar el nombre (en el registro, `{...props}` lo pisaba y el nombre no aparecía).
 */
export interface FileInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
}

const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>(
  (
    { className, label = 'Elegí un archivo o soltalo acá', helperText, onChange, ...props },
    ref
  ) => {
    const [fileName, setFileName] = React.useState<string | null>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);

    // SAFETY: the handle is read only after mount, when the element this
    // component renders is attached, so the ref is non-null.
    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    return (
      <div className="w-full">
        <label
          className={cn(
            'group flex w-full flex-col items-center justify-center gap-2 px-4 py-6',
            'border-border rounded-xl border border-dashed',
            'bg-card text-card-foreground cursor-pointer',
            'duration-fast transition-[background-color,box-shadow,border-color]',
            '[box-shadow:var(--shadow-s)]',
            'hover:border-ring/60 hover:bg-accent hover:[box-shadow:var(--shadow-m)]',
            'has-focus-visible:ring-ring/40 has-focus-visible:ring-2',
            className
          )}
        >
          <span className="bg-muted text-primary flex h-10 w-10 items-center justify-center rounded-full [box-shadow:var(--shadow-s)]">
            <MdOutlineFileUpload className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-foreground text-sm font-medium">{fileName ?? label}</span>
          {helperText && <span className="text-muted-foreground text-xs">{helperText}</span>}
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            {...props}
            onChange={(e) => {
              const file = e.target.files?.[0];
              setFileName(file?.name ?? null);
              onChange?.(e);
            }}
          />
        </label>
      </div>
    );
  }
);
FileInput.displayName = 'FileInput';

export { FileInput };
