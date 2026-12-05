import { redirect } from "next/navigation";
import { rolePath } from "@/lib/api";
import { getServerViewer } from "@/lib/server-session";

export default async function PanelHome() {
  const viewer = await getServerViewer();
  redirect(viewer ? "/panel/" + rolePath[viewer.role] : "/ingresar");
}
