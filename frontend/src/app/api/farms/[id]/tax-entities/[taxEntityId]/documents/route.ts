import { NextResponse } from 'next/server';
import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import { isGuid } from '@/core/actions/farm-dashboard-request';
import {
  TAX_DOCUMENT_MAX_BYTES,
  TAX_DOCUMENT_TYPES,
  isTaxMonth,
  type TaxDocumentType,
} from '@/core/models/tax-document.model';

/** Lo que el form puede mandar además del archivo. */
const FIELDS = ['month', 'type', 'description', 'checklistItemId', 'lotId'] as const;

/**
 * "Subir documento": reenvía el archivo (hasta 10 MB) al backend con el token de la cookie, que el navegador nunca ve.
 * Va por acá y no por una Server Action porque esas aceptan como mucho 1 MB. Devuelve el mes actualizado o el
 * ProblemDetails del backend, con su código.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; taxEntityId: string }> }
) {
  const { id, taxEntityId } = await params;
  if (!isGuid(id) || !isGuid(taxEntityId)) return new NextResponse(null, { status: 404 });

  const token = await getBackendToken();
  if (!token) return new NextResponse(null, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ detail: 'No se pudo leer el archivo.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0)
    return NextResponse.json(
      { detail: 'Elegí el archivo del documento (PDF, JPG o PNG de hasta 10 MB).' },
      { status: 400 }
    );
  if (file.size > TAX_DOCUMENT_MAX_BYTES)
    return NextResponse.json({ detail: 'El archivo no puede pasar de 10 MB.' }, { status: 400 });

  const type = form.get('type');
  const month = form.get('month');
  if (!TAX_DOCUMENT_TYPES.includes(type as TaxDocumentType))
    return NextResponse.json({ detail: 'Elegí qué documento es.' }, { status: 400 });
  if (month !== null && !isTaxMonth(month))
    return NextResponse.json({ detail: 'El mes no es válido.' }, { status: 400 });

  const body = new FormData();
  for (const field of FIELDS) {
    const value = form.get(field);
    if (typeof value === 'string' && value.trim()) body.append(field, value.trim());
  }
  body.append('file', file, file.name);

  try {
    const res = await fetch(
      `${API_ORIGIN}/api/v1/farms/${id}/tax-entities/${taxEntityId}/documents`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
        cache: 'no-store',
      }
    );
    const text = await res.text();
    return new NextResponse(text || null, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'application/json' },
    });
  } catch {
    return NextResponse.json(
      { detail: 'No pudimos subir el archivo. Probá de nuevo en unos minutos.' },
      { status: 502 }
    );
  }
}
