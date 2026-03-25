import { queryAllCalls } from "@/lib/notion";
import { Dashboard } from "@/components/dashboard/dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const calls = await queryAllCalls();

  return <Dashboard calls={calls} />;
}
