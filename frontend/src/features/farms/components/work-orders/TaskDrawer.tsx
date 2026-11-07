'use client';

import { useState } from 'react';
import { MdOutlineGroups, MdOutlineLock } from 'react-icons/md';
import { createWorkOrderAction, updateWorkOrderAction } from '@/core/actions/work-order.action';
import {
  ACTIVITY_NOTES_MAX,
  ACTIVITY_TITLE_MAX,
  type FarmActivity,
} from '@/core/models/farm-dashboard.model';
import type { Workspace } from '@/core/models/farm.model';
import type { FarmActivityVisibility } from '@/core/models/work-order.model';
import { Field, FieldError, FieldLabel } from '@/ui/components/Field';
import { Input } from '@/ui/components/Input';
import { NativeSelect, NativeSelectOption } from '@/ui/components/NativeSelect';
import { RadioCard, RadioGroup } from '@/ui/components/RadioGroup';
import { Textarea } from '@/ui/components/Textarea';
import { todayIso } from '../../lib/dashboard-view';
import { memberOptionLabel, myMember } from '../../lib/work-order-view';
import FormDrawer, { FormShell, failureCopy } from '../dashboard/FormDrawer';

const NO_MEMBER = '';

interface TaskFormProps {
  farmId: string;
  workspace: Workspace;
  campaignId: string | null;
  /** Corregir una tarea que ya existe; sin ella, es un alta. */
  task?: FarmActivity | null;
  onClose: () => void;
  onSaved: (task: FarmActivity, created: boolean) => void;
}

function TaskForm({ farmId, workspace, campaignId, task, onClose, onSaved }: TaskFormProps) {
  const isOwner = workspace.viewerRole === 'Owner';
  const me = myMember(workspace);
  // El profesional se asigna la tarea a sí mismo (o la deja sin asignar); el productor elige a cualquiera del equipo.
  const assignable = isOwner ? workspace.members : me ? [me] : [];

  const [title, setTitle] = useState(task?.title ?? '');
  const [dueDate, setDueDate] = useState(task?.plannedDate ?? todayIso());
  const [memberId, setMemberId] = useState(task?.assignee?.memberId ?? me?.id ?? NO_MEMBER);
  const [visibility, setVisibility] = useState<FarmActivityVisibility>(
    task?.visibility ?? 'General'
  );
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [touched, setTouched] = useState(false);

  const titleError = title.trim() ? null : 'Escribí qué hay que hacer.';
  const dateError = dueDate ? null : 'Elegí cuándo vence.';

  const submit = async () => {
    const input = {
      type: 'Task' as const,
      title,
      notes: notes || null,
      date: task?.date ?? dueDate,
      status: task?.status ?? ('Planned' as const),
      lotId: null,
      campaignId: task?.campaignId ?? campaignId,
      plannedDate: dueDate,
      assigneeMemberId: memberId || null,
      assigneeName: null,
      visibility,
      inputs: [],
    };
    const outcome = task
      ? await updateWorkOrderAction(farmId, task.id, input)
      : await createWorkOrderAction(farmId, input);
    if (outcome.status === 'ok') {
      onSaved(outcome.data, !task);
      return null;
    }
    return failureCopy(outcome);
  };

  return (
    <FormShell
      onClose={onClose}
      title={task ? 'Editar tarea' : 'Nueva tarea'}
      description="Un vencimiento, un trámite o un contrato del campo. Sin insumos ni hectáreas."
      submitLabel={task ? 'Guardar cambios' : 'Crear tarea'}
      pendingLabel="Guardando…"
      validate={() => {
        setTouched(true);
        return !titleError && !dateError;
      }}
      onSubmit={submit}
    >
      <Field data-invalid={touched && titleError ? true : undefined}>
        <FieldLabel htmlFor="task-title">Qué hay que hacer</FieldLabel>
        <Input
          id="task-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Vence el anticipo de Ganancias"
          maxLength={ACTIVITY_TITLE_MAX}
          autoComplete="off"
          aria-invalid={touched && titleError !== null}
          autoFocus
        />
        {touched && titleError && <FieldError>{titleError}</FieldError>}
      </Field>

      <Field data-invalid={touched && dateError ? true : undefined}>
        <FieldLabel htmlFor="task-due">Vence el</FieldLabel>
        <Input
          id="task-due"
          type="date"
          className="max-w-52"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          aria-invalid={touched && dateError !== null}
        />
        {touched && dateError && <FieldError>{dateError}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="task-assignee">Responsable</FieldLabel>
        <NativeSelect
          id="task-assignee"
          value={memberId}
          onChange={(event) => setMemberId(event.target.value)}
        >
          {assignable.map((member) => (
            <NativeSelectOption key={member.id} value={member.id}>
              {member.id === me?.id
                ? `Yo (${memberOptionLabel(member)})`
                : memberOptionLabel(member)}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={NO_MEMBER}>Sin asignar</NativeSelectOption>
        </NativeSelect>
      </Field>

      <Field>
        <FieldLabel id="task-visibility-label">Quién la ve</FieldLabel>
        <RadioGroup
          aria-labelledby="task-visibility-label"
          value={visibility}
          onValueChange={(value) => setVisibility(value as FarmActivityVisibility)}
          className="flex flex-col gap-2"
        >
          <RadioCard
            value="General"
            icon={<MdOutlineGroups />}
            title="Todo el equipo"
            description="La ven el productor y todos los profesionales del campo."
          />
          <RadioCard
            value="Private"
            icon={<MdOutlineLock />}
            title="Privada"
            description={
              isOwner
                ? 'Solo vos y el responsable. El resto del equipo no la ve.'
                : 'Solo vos y el productor. El resto del equipo no la ve.'
            }
          />
        </RadioGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor="task-notes">Notas (opcional)</FieldLabel>
        <Textarea
          id="task-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={ACTIVITY_NOTES_MAX}
          rows={3}
        />
      </Field>
    </FormShell>
  );
}

interface TaskDrawerProps extends TaskFormProps {
  open: boolean;
}

/** Alta o corrección de una tarea del equipo (no agronómica): la crea cualquiera del equipo. */
export default function TaskDrawer({ open, ...props }: TaskDrawerProps) {
  return (
    <FormDrawer open={open} onClose={props.onClose}>
      <TaskForm {...props} />
    </FormDrawer>
  );
}
