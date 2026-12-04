import { notFound } from "next/navigation";
import { Panel } from "@/components/panel";
import { rolePath } from "@/lib/api";

export const metadata = { title: "Panel" };
export default async function Page({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!Object.values(rolePath).includes(role)) notFound();
  return <Panel routeRole={role} />;
}
