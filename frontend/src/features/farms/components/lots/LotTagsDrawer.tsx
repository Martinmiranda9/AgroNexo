'use client';

import { useState, type KeyboardEvent } from 'react';
import { MdErrorOutline, MdOutlineDelete, MdOutlineEdit } from 'react-icons/md';
import {
  createLotTagAction,
  deleteLotTagAction,
  renameLotTagAction,
  setLotTagsAction,
} from '@/core/actions/lot-tags.action';
import { LOT_TAG_NAME_MAX, type Lot, type LotTag } from '@/core/models/farm-dashboard.model';
import { Alert, AlertDescription } from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';
import { CheckboxCard } from '@/ui/components/Checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/Dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/ui/components/Field';
import { IconButton } from '@/ui/components/IconButton';
import { Input } from '@/ui/components/Input';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/ui/components/Item';
import { toast } from '@/ui/components/Toaster';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';
import { lotCountLabel } from '../../lib/plan-view';

const byName = (a: LotTag, b: LotTag) => a.name.localeCompare(b.name, 'es');

/** `lot`: las etiquetas de un lote. `farm`: administrar las del campo (solo el productor), sin lote. */
export type LotTagsTarget = { kind: 'lot'; lot: Lot } | { kind: 'farm' };
interface LotTagsFormProps {
  farmId: string;
  target: LotTagsTarget;
  /** Lotes del campo: para contar en cuántos está cada etiqueta. */
  lots: Lot[];
  /** Etiquetas del campo. */
  tags: LotTag[];
  /** Crear, renombrar y borrar etiquetas: solo el productor dueño. El agrónomo solo las asigna. */
  canManageTags: boolean;
  /** Se crearon, renombraron o borraron etiquetas: la pantalla vuelve a pedir los datos. */
  onTagsChanged: () => void;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function LotTagsForm({
  farmId,
  target,
  lots,
  tags: farmTags,
  canManageTags,
  onTagsChanged,
  onClose,
  onSaved,
}: LotTagsFormProps) {
  const lot = target.kind === 'lot' ? target.lot : null;
  const [tags, setTags] = useState<LotTag[]>(farmTags);
  const [checkedIds, setCheckedIds] = useState<string[]>(lot?.tags.map((tag) => tag.id) ?? []);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string; error: string | null } | null>(
    null
  );
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState<LotTag | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const usage = (tagId: string) =>
    lots.filter((other) => other.tags.some((tag) => tag.id === tagId)).length;

  const toggle = (tagId: string, checked: boolean) =>
    setCheckedIds((current) =>
      checked ? [...current, tagId] : current.filter((checkedId) => checkedId !== tagId)
    );

  const create = async () => {
    if (!newName.trim()) {
      setCreateError('Escribí el nombre de la etiqueta.');
      return;
    }
    setCreating(true);
    const result = await createLotTagAction(farmId, newName);
    setCreating(false);
    if (result.status !== 'ok') {
      setCreateError(failureCopy(result));
      return;
    }
    setCreateError(null);
    setNewName('');
    setTags((current) => [...current, result.data].sort(byName));
    if (lot) setCheckedIds((current) => [...current, result.data.id]);
    onTagsChanged();
  };

  const createOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter crea la etiqueta en vez de guardar todo el formulario.
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void create();
  };

  const rename = async () => {
    if (!editing) return;
    setRenaming(true);
    const result = await renameLotTagAction(farmId, editing.id, editing.name);
    setRenaming(false);
    if (result.status !== 'ok') {
      setEditing({ ...editing, error: failureCopy(result) });
      return;
    }
    setTags((current) =>
      current.map((tag) => (tag.id === result.data.id ? result.data : tag)).sort(byName)
    );
    setEditing(null);
    onTagsChanged();
  };

  const renameOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void rename();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setEditing(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletePending(true);
    const result = await deleteLotTagAction(farmId, deleting.id);
    setDeletePending(false);
    if (result.status !== 'ok') {
      setDeleteError(failureCopy(result));
      return;
    }
    setTags((current) => current.filter((tag) => tag.id !== deleting.id));
    setCheckedIds((current) => current.filter((checkedId) => checkedId !== deleting.id));
    toast.success(`Borraste la etiqueta ${deleting.name}`);
    setDeleting(null);
    onTagsChanged();
  };

  const submit = async () => {
    // Administrando las del campo, cada cambio ya se guardó: "Listo" solo cierra.
    if (!lot) {
      onClose();
      return null;
    }
    const result = await setLotTagsAction(farmId, lot.id, checkedIds);
    if (result.status !== 'ok') {
      const error = failureCopy(result);
      toast.error('No pudimos guardar las etiquetas', { description: error });
      return error;
    }
    onSaved(`Guardaste las etiquetas de ${lot.name}`);
    return null;
  };

  return (
    <FormShell
      onClose={onClose}
      title={lot ? `Etiquetas de ${lot.name}` : 'Etiquetas del campo'}
      description="Sirven para agrupar y filtrar los lotes del campo."
      submitLabel={lot ? 'Guardar' : 'Listo'}
      pendingLabel="Guardando…"
      onSubmit={submit}
    >
      <FieldSet>
        <FieldLegend variant="label">Etiquetas del campo</FieldLegend>
        {tags.length === 0 && (
          <FieldDescription>
            {canManageTags
              ? 'Todavía no hay etiquetas. Creá la primera acá abajo.'
              : 'Todavía no hay etiquetas. Las crea el productor.'}
          </FieldDescription>
        )}
        {tags.map((tag) =>
          editing?.id === tag.id ? (
            <Field key={tag.id} data-invalid={editing.error ? true : undefined}>
              <FieldLabel htmlFor={`rename-${tag.id}`}>Nuevo nombre de {tag.name}</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id={`rename-${tag.id}`}
                  value={editing.name}
                  maxLength={LOT_TAG_NAME_MAX}
                  autoComplete="off"
                  autoFocus
                  aria-invalid={editing.error !== null}
                  onChange={(event) =>
                    setEditing({ ...editing, name: event.target.value, error: null })
                  }
                  onKeyDown={renameOnEnter}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                  disabled={renaming}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  onClick={() => void rename()}
                  loading={renaming}
                  loadingText="Guardando…"
                >
                  Renombrar
                </Button>
              </div>
              {editing.error && <FieldError>{editing.error}</FieldError>}
            </Field>
          ) : (
            <div key={tag.id} className="flex items-center gap-1">
              {lot ? (
                <CheckboxCard
                  className="min-w-0 flex-1"
                  title={tag.name}
                  description={lotCountLabel(usage(tag.id))}
                  checked={checkedIds.includes(tag.id)}
                  onCheckedChange={(checked) => toggle(tag.id, checked)}
                />
              ) : (
                <Item variant="outline" className="min-w-0 flex-1">
                  <ItemContent>
                    <ItemTitle>{tag.name}</ItemTitle>
                    <ItemDescription>{lotCountLabel(usage(tag.id))}</ItemDescription>
                  </ItemContent>
                </Item>
              )}
              {canManageTags && (
                <>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    shape="round"
                    aria-label={`Renombrar ${tag.name}`}
                    onClick={() => setEditing({ id: tag.id, name: tag.name, error: null })}
                  >
                    <MdOutlineEdit aria-hidden />
                  </IconButton>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    shape="round"
                    aria-label={`Borrar ${tag.name}`}
                    onClick={() => {
                      setDeleteError(null);
                      setDeleting(tag);
                    }}
                  >
                    <MdOutlineDelete aria-hidden />
                  </IconButton>
                </>
              )}
            </div>
          )
        )}
      </FieldSet>

      {canManageTags ? (
        <Field data-invalid={createError ? true : undefined}>
          <FieldLabel htmlFor="new-lot-tag">Nueva etiqueta</FieldLabel>
          <div className="flex gap-2">
            <Input
              id="new-lot-tag"
              value={newName}
              maxLength={LOT_TAG_NAME_MAX}
              placeholder="Por ejemplo, Ambiente bajo"
              autoComplete="off"
              aria-invalid={createError !== null}
              onChange={(event) => {
                setNewName(event.target.value);
                setCreateError(null);
              }}
              onKeyDown={createOnEnter}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void create()}
              loading={creating}
              loadingText="Creando…"
            >
              Crear
            </Button>
          </div>
          {createError ? (
            <FieldError>{createError}</FieldError>
          ) : (
            <FieldDescription>
              Borrar una etiqueta la saca de todos los lotes que la tienen.
            </FieldDescription>
          )}
        </Field>
      ) : (
        <FieldDescription>
          Las etiquetas las crea el productor. Vos podés elegir cuáles lleva cada lote.
        </FieldDescription>
      )}

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !deletePending && !open && setDeleting(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>¿Borrar la etiqueta {deleting?.name}?</DialogTitle>
            <DialogDescription>
              Sale de {lotCountLabel(deleting ? usage(deleting.id) : 0)}. Los lotes no cambian.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <Alert variant="destructive" role="alert">
              <MdErrorOutline aria-hidden />
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setDeleting(null)}
              disabled={deletePending}
            >
              Volver
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={() => void confirmDelete()}
              loading={deletePending}
              loadingText="Borrando…"
            >
              Borrar etiqueta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FormShell>
  );
}

interface LotTagsDrawerProps extends Omit<LotTagsFormProps, 'target'> {
  /** `null`: cerrado. */
  target: LotTagsTarget | null;
}

/**
 * M1.4 · Etiquetas de un lote, o las del campo. El productor dueño y el agrónomo del equipo eligen cuáles lleva cada
 * lote; el productor además las crea, renombra y borra. Sin color: se distinguen por el nombre.
 */
export default function LotTagsDrawer({ target, ...props }: LotTagsDrawerProps) {
  // Mientras se cierra, el formulario sigue mostrando lo último para que la animación no quede vacía.
  const [lastTarget, setLastTarget] = useState<LotTagsTarget | null>(target);
  if (target && target !== lastTarget) setLastTarget(target);
  const shown = target ?? lastTarget;

  return (
    <FormDrawer open={target !== null} onClose={props.onClose}>
      {shown && <LotTagsForm target={shown} {...props} />}
    </FormDrawer>
  );
}
