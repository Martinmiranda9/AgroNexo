import { NextResponse } from 'next/server';
import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import { isGuid } from '@/core/actions/farm-dashboard-request';

/**
 * "Descargar" un documento del mes: trae el archivo del backend con el token de la cookie (el navegador nunca lo ve) y
 * lo devuelve como descarga. Los permisos son los de los datos fiscales: sin permiso, 403; sin acceso o sin archivo, 404.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; taxEntityId: string; documentId: string }> }
) {
  const { id, taxEntityId, documentId } = await params;
  if (!isGuid(id) || !isGuid(taxEntityId) || !isGuid(documentId))
    return new NextResponse(null, { status: 404 });

  const token = await getBackendToken();
  if (!token) return new NextResponse(null, { status: 401 });

  try {
    const res = await fetch(
      `${API_ORIGIN}/api/v1/farms/${id}/tax-entities/${taxEntityId}/documents/${documentId}/file`,
      { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
    );
    if (!res.ok)
      return new NextResponse(null, {
        status: res.status === 404 || res.status === 403 ? res.status : 502,
      });

    return new NextResponse(await res.arrayBuffer(), {
      headers: {
        'Content-Type': res.headers.get('Content-Type') ?? 'application/octet-stream',
        'Content-Disposition':
          res.headers.get('Content-Disposition') ??
          `attachment; filename="documento-${documentId}"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
