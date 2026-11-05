import { redirect } from 'next/navigation';
import { farmSectionRoute } from '@/shared/constants/routes';

interface FarmActivitiesPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ campaign?: string }>;
}

/** La solapa Actividades pasó a ser Órdenes: los links viejos siguen andando, con la misma campaña. */
export default async function FarmActivitiesPage({
  params,
  searchParams,
}: FarmActivitiesPageProps) {
  const [{ id }, { campaign }] = await Promise.all([params, searchParams]);
  redirect(farmSectionRoute(id, 'workOrders', campaign));
}
