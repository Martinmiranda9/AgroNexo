'use server';

import { API_ORIGIN } from '@/core/config/api';
import { getBackendToken } from '@/core/auth/server';
import type { AccountantPortfolio } from '@/core/models/accountant-portfolio.model';
import { isTaxMonth } from '@/core/models/tax-document.model';

export type GetAccountantPortfolioResult =
  | { status: 'ok'; portfolio: AccountantPortfolio }
  /** No es contador. */
  | { status: 'forbidden' }
  | { status: 'invalid' | 'unauthorized' | 'unavailable' };

/** La cartera del contador para un mes (`AAAA-MM`; sin mes, el anterior al en curso, que es el que se cierra). */
export async function getAccountantPortfolioAction(
  month?: string
): Promise<GetAccountantPortfolioResult> {
  if (month !== undefined && !isTaxMonth(month)) return { status: 'invalid' };

  const token = await getBackendToken();
  if (!token) return { status: 'unauthorized' };

  try {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await fetch(`${API_ORIGIN}/api/v1/accountant/portfolio${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) return { status: 'ok', portfolio: (await res.json()) as AccountantPortfolio };
    if (res.status === 400) return { status: 'invalid' };
    if (res.status === 401) return { status: 'unauthorized' };
    if (res.status === 403) return { status: 'forbidden' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}
