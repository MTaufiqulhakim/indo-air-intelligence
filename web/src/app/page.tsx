import { loadDashboardBundle } from "@/lib/data";
import { DashboardClient } from "@/components/DashboardClient";

export const revalidate = 3600;

export default async function HomePage() {
  const bundle = await loadDashboardBundle();
  return <DashboardClient bundle={bundle} />;
}
