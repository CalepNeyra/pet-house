import { notFound } from "next/navigation";
import { ConsultationPage } from "@/components/vet-portal/consultation";
import { VetAgenda } from "@/components/vet-portal/agenda";
import { VetConsultations, VetHome, VetPatient, VetPatients, VetProfile, VetRecords } from "@/components/vet-portal/pages";

export default async function Page({ params, searchParams }: { params: Promise<{ section?: string[] }>; searchParams: Promise<{ paciente?: string }> }) {
  const { section = [] } = await params;
  const [area, id, extra] = section;
  if (extra) notFound();
  if (!area) return <VetHome />;
  if (area === "agenda" && !id) return <VetAgenda />;
  if (area === "pacientes") return id ? <VetPatient id={id} /> : <VetPatients />;
  if (area === "consultas") return id ? <ConsultationPage key={id} id={id} /> : <VetConsultations />;
  if (area === "historial" && !id) return <VetRecords mode="history" initialPatient={(await searchParams).paciente} />;
  if (area === "vacunacion" && !id) return <VetRecords mode="vaccines" initialPatient={(await searchParams).paciente} />;
  if (area === "perfil" && !id) return <VetProfile />;
  notFound();
}
