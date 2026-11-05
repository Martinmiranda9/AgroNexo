import { NextResponse } from 'next/server';
import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import { isGuid } from '@/core/actions/farm-dashboard-request';

/**
 * "Descargar orden": trae el PDF del backend con el token de la cookie (el navegador nunca lo ve) y lo devuelve como
 * descarga. Los permisos son los de ver la orden: sin acceso, 404.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; orderId: string }> }
) {
  const { id, orderId } = await params;
  if (!isGuid(id) || !isGuid(orderId)) return new NextResponse(null, { status: 404 });

  const token = await getBackendToken();
  if (!token) return new NextResponse(null, { status: 401 });

  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/farms/${id}/activities/${orderId}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return new NextResponse(null, { status: res.status === 404 ? 404 : 502 });

    return new NextResponse(await res.arrayBuffer(), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition':
          res.headers.get('Content-Disposition') ?? `attachment; filename="orden-${orderId}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
