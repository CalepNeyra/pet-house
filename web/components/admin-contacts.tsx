"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiError, api, errorMessage, showDateTime } from "@/lib/api";
import { contactStatuses, contactTopics, statusLabels, topicLabels, type ContactStatus, type Inquiry, type InquiryDetail } from "@/lib/contact";
import { Block, Empty, field } from "./panel-ui";

type Inbox = { items: Inquiry[]; total: number; page: number; pageSize: number };

export function AdminContacts() {
  const router = useRouter();
  const [filters, setFilters] = useState({ q: "", status: "", topic: "" });
  const [page, setPage] = useState(1);
  const [revision, refresh] = useState(0);
  const [inbox, setInbox] = useState<Inbox>();
  const [listError, setListError] = useState("");
  const [selected, setSelected] = useState("");
  const [detail, setDetail] = useState<InquiryDetail>();
  const [detailError, setDetailError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const onError = useCallback((failure: unknown) => {
    if (failure instanceof ApiError && failure.status === 401) router.replace("/ingresar");
    return errorMessage(failure);
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page) });
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
    setListError("");
    api<Inbox>("/admin/contacts?" + query, "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setInbox(data); })
      .catch((error) => { if (!controller.signal.aborted) setListError(onError(error)); });
    return () => controller.abort();
  }, [filters, page, revision, onError]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    api<InquiryDetail>("/admin/contacts/" + encodeURIComponent(selected), "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setDetail(data); })
      .catch((error) => { if (!controller.signal.aborted) setDetailError(onError(error)); });
    return () => controller.abort();
  }, [selected, revision, onError]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setInbox(undefined); setPage(1);
    setFilters({ q: field(data, "q"), status: field(data, "status"), topic: field(data, "topic") });
  }

  async function updateStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !detail) return;
    const status = field(new FormData(event.currentTarget), "status") as ContactStatus;
    if (status === detail.status) return;
    setSaving(true); setDetailError(""); setNotice("");
    try {
      const updated = await api<InquiryDetail>(`/admin/contacts/${encodeURIComponent(detail.id)}/status`, "PUT", { status });
      setDetail(updated); setNotice("Estado actualizado.");
      if (page > 1 && inbox?.items.length === 1 && filters.status && filters.status !== status) setPage(page - 1);
      refresh((count) => count + 1);
    } catch (failure) { setDetailError(onError(failure)); }
    finally { setSaving(false); }
  }

  return <div className="panel-columns">
    <Block title="Bandeja de consultas" description="Búsqueda por nombre, correo o contenido del mensaje.">
      <form className="stack-form" onSubmit={search}>
        <label>Buscar<input name="q" maxLength={100} type="search" /></label>
        <label>Estado<select name="status"><option value="">Todos los estados</option>{contactStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
        <label>Motivo<select name="topic"><option value="">Todos los motivos</option>{contactTopics.map((topic) => <option key={topic} value={topic}>{topicLabels[topic]}</option>)}</select></label>
        <button className="button button-outline" type="submit">Aplicar filtros</button>
      </form>
      {listError ? <p className="feedback error mt-4" role="alert">{listError} <button type="button" className="button button-outline button-small" onClick={() => refresh(revision + 1)}>Reintentar</button></p> : !inbox ? <p className="mt-4" role="status">Cargando consultas…</p> : <div className="mt-4">
        {inbox.items.length ? <ul className="item-list">{inbox.items.map((item) => <li className="item-row" key={item.id}>
          <div className="item-main"><strong>{item.name} · {topicLabels[item.topic]}</strong><span>{showDateTime(item.receivedAt)} · {statusLabels[item.status]}</span></div>
          <button type="button" className="button button-outline button-small" aria-pressed={selected === item.id} disabled={saving} onClick={() => {
            if (selected === item.id) return;
            setDetail(undefined); setDetailError(""); setNotice(""); setSelected(item.id);
          }}>Ver detalle</button>
        </li>)}</ul> : <Empty>No hay consultas para los filtros elegidos.</Empty>}
        {inbox.total > inbox.pageSize && <div className="row-actions mt-4">
          <button type="button" className="button button-outline button-small" disabled={page === 1} onClick={() => { setInbox(undefined); setPage(page - 1); }}>Anterior</button>
          <span>Página {page} de {Math.ceil(inbox.total / inbox.pageSize)}</span>
          <button type="button" className="button button-outline button-small" disabled={page * inbox.pageSize >= inbox.total} onClick={() => { setInbox(undefined); setPage(page + 1); }}>Siguiente</button>
        </div>}
      </div>}
    </Block>
    <Block title="Detalle de la consulta">
      {detailError && <p className="feedback error" role="alert">{detailError} {!detail && <button className="button button-outline button-small" type="button" onClick={() => { setDetailError(""); refresh(revision + 1); }}>Reintentar</button>}</p>}
      {notice && <p className="feedback success" role="status">{notice}</p>}
      {!selected ? <Empty>Elige una consulta para revisar el mensaje.</Empty> : !detail ? !detailError && <p role="status">Cargando mensaje…</p> : <>
        <dl className="history-card">
          <div><dt>Remitente</dt><dd>{detail.name}</dd></div><div><dt>Correo electrónico</dt><dd>{detail.email}</dd></div>
          {detail.phone && <div><dt>Teléfono</dt><dd>{detail.phone}</dd></div>}
          <div><dt>Motivo</dt><dd>{topicLabels[detail.topic]}</dd></div><div><dt>Recibida</dt><dd>{showDateTime(detail.receivedAt)}</dd></div>
          <div><dt>Mensaje</dt><dd className="whitespace-pre-wrap">{detail.message}</dd></div>
        </dl>
        <form key={`${detail.id}-${detail.status}`} className="stack-form mt-4" onSubmit={updateStatus}>
          <label>Estado<select name="status" defaultValue={detail.status} disabled={saving}>{contactStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
          <button type="submit" className="button button-primary" disabled={saving}>{saving ? "Guardando…" : "Guardar estado"}</button>
        </form>
      </>}
    </Block>
  </div>;
}
