'use server';

import { getBackendToken } from '@/core/auth/server';
import {
  ACTIVITY_NOTES_MAX,
  ACTIVITY_TITLE_MAX,
  type FarmActivity,
  type FarmMutationResult,
} from '@/core/models/farm-dashboard.model';
import { HARVEST_KG_MAX, MOISTURE_MAX } from '@/core/models/harvest.model';
import {
  ASSIGNEE_NAME_MAX,
  PRODUCT_NAME_MAX,
  WORK_ORDER_INPUTS_MAX,
  type GetWorkOrderResult,
  type WorkOrderDetail,
  type WorkOrderExecutionInput,
  type WorkOrderInput,
  type WorkOrderShareLink,
} from '@/core/models/work-order.model';
import {
  farmMutation,
  farmQuery,
  isGuid,
  isPositiveNumber,
  trimText,
} from './farm-dashboard-request';

const activitiesPath = (farmId: string) => `/api/v1/farms/${farmId}/activities`;

/** El cuerpo que espera el backend, o `null` si algo está fuera de sus límites (se corta antes de mandarlo). */
function orderBody(input: WorkOrderInput) {
  const title = trimText(input?.title);
  const notes = trimText(input?.notes);
  const assigneeName = trimText(input?.assigneeName);
  const inputs = Array.isArray(input?.inputs) ? input.inputs : [];

  if (!title || title.length > ACTIVITY_TITLE_MAX || notes.length > ACTIVITY_NOTES_MAX) return null;
  if (assigneeName.length > ASSIGNEE_NAME_MAX || inputs.length > WORK_ORDER_INPUTS_MAX) return null;
  if (
    inputs.some(
      (i) =>
        !i.productName?.trim() ||
        i.productName.trim().length > PRODUCT_NAME_MAX ||
        !isPositiveNumber(i.dose)
    )
  )
    return null;

  return {
    type: input.type,
    title,
    notes: notes || null,
    date: input.date,
    status: input.status,
    lotId: isGuid(input.lotId) ? input.lotId : null,
    campaignId: isGuid(input.campaignId) ? input.campaignId : null,
    plannedDate: input.plannedDate || null,
    assigneeMemberId: isGuid(input.assigneeMemberId) ? input.assigneeMemberId : null,
    assigneeName: assigneeName || null,
    visibility: input.visibility,
    inputs: inputs.map((i) => ({
      productName: i.productName.trim(),
      type: i.type,
      dose: i.dose,
      doseUnit: i.doseUnit,
    })),
  };
}

/**
 * Alta de una orden o una tarea del campo. Las órdenes agronómicas las crean el productor y el agrónomo (el backend
 * responde 403 al resto); las tareas, cualquiera del equipo.
 */
export async function createWorkOrderAction(
  farmId: string,
  input: WorkOrderInput
): Promise<FarmMutationResult<FarmActivity>> {
  if (!isGuid(farmId)) return { status: 'not-found' };
  const body = orderBody(input);
  if (!body) return { status: 'invalid', message: null };
  return farmMutation<FarmActivity>(activitiesPath(farmId), 'POST', body);
}

/** El productor o quien la registró corrige la orden o la tarea (el estado va aparte). */
export async function updateWorkOrderAction(
  farmId: string,
  activityId: string,
  input: WorkOrderInput
): Promise<FarmMutationResult<FarmActivity>> {
  if (!isGuid(farmId) || !isGuid(activityId)) return { status: 'not-found' };
  const body = orderBody(input);
  if (!body) return { status: 'invalid', message: null };
  return farmMutation<FarmActivity>(`${activitiesPath(farmId)}/${activityId}`, 'PUT', body);
}

/** Detalle con el dibujo del lote y el historial de estados. Una tarea privada ajena responde 404. */
export async function getWorkOrderAction(
  farmId: string,
  activityId: string
): Promise<GetWorkOrderResult> {
  if (!isGuid(farmId) || !isGuid(activityId)) return { status: 'not-found' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const result = await farmQuery<WorkOrderDetail>(
      `${activitiesPath(farmId)}/${activityId}`,
      token
    );
    return result.status === 'ok'
      ? { status: 'ok', order: result.data }
      : { status: result.status };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Finaliza la orden con lo que realmente se hizo (fecha, hectáreas, dosis aplicada y una nota). */
export async function executeWorkOrderAction(
  farmId: string,
  activityId: string,
  input: WorkOrderExecutionInput
): Promise<FarmMutationResult<FarmActivity>> {
  if (!isGuid(farmId) || !isGuid(activityId)) return { status: 'not-found' };

  const note = trimText(input?.note);
  if (!input?.executedOn || note.length > ACTIVITY_NOTES_MAX)
    return { status: 'invalid', message: null };
  if (input.executedHectares !== null && !isPositiveNumber(input.executedHectares))
    return { status: 'invalid', message: null };
  const applied = (input.appliedInputs ?? []).filter((i) => isGuid(i.inputId));
  if (applied.some((i) => !isPositiveNumber(i.appliedDose)))
    return { status: 'invalid', message: null };

  // La producción de una cosecha es opcional; si viene, con kg y una humedad de 0 a 100 %.
  const harvestedKg = input.harvestedKg ?? null;
  const moisture = harvestedKg === null ? null : (input.moisturePercent ?? null);
  if (harvestedKg !== null && (!isPositiveNumber(harvestedKg) || harvestedKg > HARVEST_KG_MAX))
    return { status: 'invalid', message: null };
  if (
    moisture !== null &&
    !(Number.isFinite(moisture) && moisture >= 0 && moisture <= MOISTURE_MAX)
  )
    return { status: 'invalid', message: null };

  return farmMutation<FarmActivity>(`${activitiesPath(farmId)}/${activityId}/execution`, 'POST', {
    executedOn: input.executedOn,
    executedHectares: input.executedHectares,
    note: note || null,
    appliedInputs: applied,
    harvestedKg,
    moisturePercent: moisture,
    harvestLotCropId:
      harvestedKg !== null && isGuid(input.harvestLotCropId) ? input.harvestLotCropId : null,
  });
}

/** Copia la orden para otro lote; queda Pendiente. */
export async function duplicateWorkOrderAction(
  farmId: string,
  activityId: string,
  lotId: string
): Promise<FarmMutationResult<FarmActivity>> {
  if (!isGuid(farmId) || !isGuid(activityId) || !isGuid(lotId)) return { status: 'not-found' };
  return farmMutation<FarmActivity>(`${activitiesPath(farmId)}/${activityId}/duplicates`, 'POST', {
    lotId,
  });
}

/** El productor o quien la registró la borra. */
export async function deleteWorkOrderAction(
  farmId: string,
  activityId: string
): Promise<FarmMutationResult<void>> {
  if (!isGuid(farmId) || !isGuid(activityId)) return { status: 'not-found' };
  return farmMutation<void>(`${activitiesPath(farmId)}/${activityId}`, 'DELETE');
}

/** Link nuevo de solo lectura para el contratista; los anteriores de la orden dejan de servir. */
export async function createWorkOrderShareLinkAction(
  farmId: string,
  activityId: string
): Promise<FarmMutationResult<WorkOrderShareLink>> {
  if (!isGuid(farmId) || !isGuid(activityId)) return { status: 'not-found' };
  return farmMutation<WorkOrderShareLink>(
    `${activitiesPath(farmId)}/${activityId}/share-links`,
    'POST'
  );
}
