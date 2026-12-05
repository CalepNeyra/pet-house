import { notFound } from "next/navigation";
import { AdminContacts } from "@/components/admin-contacts";
import { Appointments } from "@/components/admin-portal/appointments";
import { Accounts, Pets, Services } from "@/components/admin-portal/catalog";
import { OverviewPage, Reports } from "@/components/admin-portal/overview";
import { Profile, Schedule, SettingsPage } from "@/components/admin-portal/settings";
import { PortalHeading } from "@/components/private-portal";

export default async function Page({ params, searchParams }: {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<{ profesional?: string; titular?: string }>;
}) {
  const { section = [] } = await params;
  if (section.length > 1) notFound();
  switch (section[0]) {
    case undefined: return <OverviewPage />;
    case "citas": return <Appointments />;
    case "veterinarios": return <Accounts role="VET" />;
    case "clientes": return <Accounts role="CLIENT" />;
    case "mascotas": return <Pets ownerId={(await searchParams).titular} />;
    case "servicios": return <Services />;
    case "horarios": return <Schedule initialVet={(await searchParams).profesional} />;
    case "reportes": return <Reports />;
    case "configuracion": return <SettingsPage />;
    case "perfil": return <Profile />;
    case "consultas": return <><PortalHeading title="Consultas recibidas" description="Organiza los mensajes del formulario público de PetHouse." /><AdminContacts /></>;
    default: notFound();
  }
}
