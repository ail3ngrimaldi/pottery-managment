"use client";

import Link from "next/link";
import { startTransition, useActionState, useMemo, useRef, useState } from "react";
import { importAction, type ImportState } from "./actions";
import { FIELD_LABEL, slotText, type ParsedRow } from "@/lib/importer";
import { CATEGORY_LABEL, plural } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { Card, Notice, buttonClass, cx } from "@/components/ui";

type RowFilter = "todas" | "avisos" | "fuera";

export function ImportWizard() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importAction, { step: "idle" });
  const [file, setFile] = useState<File | null>(null);
  const [createSlots, setCreateSlots] = useState(true);
  const [filter, setFilter] = useState<RowFilter>("todas");
  const inputRef = useRef<HTMLInputElement>(null);

  const send = (f: File, mode: "preview" | "commit") => {
    const fd = new FormData();
    fd.set("file", f);
    fd.set("mode", mode);
    if (createSlots) fd.set("createSlots", "on");
    startTransition(() => action(fd));
  };

  const reset = () => {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
    startTransition(() => action(new FormData()));
  };

  if (state.step === "done") {
    const s = state.summary;
    return (
      <Card className="p-6 text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-ok text-xl text-white">✓</div>
        <h2 className="font-display text-2xl">¡Listo! {s.students === 1 ? "Se importó 1 alumna" : `Se importaron ${s.students} alumnas`}</h2>
        <p className="mt-2 text-sm text-ink-2">
          {plural(s.accounts, "cuenta de acceso nueva", "cuentas de acceso nuevas")}
          {s.slots > 0 && ` · ${plural(s.slots, "turno creado", "turnos creados")}`}
          {s.skipped > 0 && ` · ${plural(s.skipped, "fila salteada", "filas salteadas")}`}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/admin/alumnas/invitaciones" className={buttonClass("primary")}>
            Mandar invitaciones a la app
          </Link>
          <Link href="/admin/alumnas" className={buttonClass("secondary")}>
            Ver alumnas
          </Link>
        </div>
      </Card>
    );
  }

  if (state.step === "preview" && file) {
    return (
      <Preview
        state={state}
        filter={filter}
        setFilter={setFilter}
        createSlots={createSlots}
        setCreateSlots={setCreateSlots}
        pending={pending}
        onConfirm={() => send(file, "commit")}
        onReset={reset}
      />
    );
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h2 className="font-display text-xl">1 · Prepará la planilla</h2>
        <p className="mt-1 text-sm text-ink-2">
          Podés usar el Excel que ya tienen: reconocemos columnas como <b>Nombre</b> (o Nombre y Apellido por separado),{" "}
          <b>Teléfono</b>/<b>Celular</b>, <b>Email</b>, <b>Grupo</b> (o Edad), <b>Turno</b> (ej. “Martes 18:30”, o Día y
          Hora en columnas separadas) y <b>Responsable</b> para los chicos. Si cada hoja es un turno (ej. “Martes 18hs”),
          también funciona.
        </p>
        <a href="/plantilla-alumnas.xlsx" download className={buttonClass("secondary", "sm", "mt-4")}>
          ⤓ Descargar plantilla de ejemplo
        </a>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-display text-xl">2 · Subí el archivo</h2>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,.xls"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setFile(f);
              send(f, "preview");
            }
          }}
        />
        <button
          type="button"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) {
              setFile(f);
              send(f, "preview");
            }
          }}
          className="flex h-36 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-ink-3 text-sm text-ink-2 transition-colors hover:border-ink hover:bg-paper-2"
        >
          {pending ? (
            <span>Leyendo {file?.name}…</span>
          ) : (
            <>
              <span className="text-ink">Tocá para elegir el Excel</span>
              <span className="text-[12px] text-ink-3">o arrastralo acá · .xlsx o .csv</span>
            </>
          )}
        </button>
        <p className="mt-3 text-[12px] text-ink-3">Antes de guardar nada te mostramos cómo quedó cada fila para que lo revises.</p>
        {state.step === "idle" && state.error && (
          <div className="mt-3">
            <Notice tone="bad">{state.error}</Notice>
          </div>
        )}
      </Card>
    </div>
  );
}

function Preview({
  state,
  filter,
  setFilter,
  createSlots,
  setCreateSlots,
  pending,
  onConfirm,
  onReset,
}: {
  state: Extract<ImportState, { step: "preview" }>;
  filter: RowFilter;
  setFilter: (f: RowFilter) => void;
  createSlots: boolean;
  setCreateSlots: (v: boolean) => void;
  pending: boolean;
  onConfirm: () => void;
  onReset: () => void;
}) {
  const a = state.analysis;
  const ok = a.rows.filter((r) => r.status === "ok").length;
  const warn = a.rows.filter((r) => r.status === "aviso").length;
  const out = a.rows.filter((r) => r.status === "error" || r.status === "duplicado").length;
  const toImport = ok + warn;
  const visible = useMemo(
    () =>
      a.rows.filter((r) =>
        filter === "avisos" ? r.status === "aviso" : filter === "fuera" ? r.status === "error" || r.status === "duplicado" : true,
      ),
    [a.rows, filter],
  );
  const multiSheet = a.sheets.length > 1;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <div className="eyebrow">Se van a importar</div>
          <div className="mt-2 font-display text-[32px] font-light leading-none">{toImport}</div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">Con avisos</div>
          <div className="mt-2 font-display text-[32px] font-light leading-none text-warn">{warn}</div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">No se importan</div>
          <div className="mt-2 font-display text-[32px] font-light leading-none text-ink-3">{out}</div>
        </Card>
      </div>

      <Card className="space-y-2 p-5 text-sm">
        <div className="font-medium">Archivo: {state.fileName}</div>
        {a.sheets.map((s) => (
          <div key={s.name} className="text-ink-2">
            {multiSheet && <span className="font-medium text-ink">Hoja “{s.name}”: </span>}
            {s.skipped ? (
              <span className="text-ink-3">no se usa ({s.skipped.toLowerCase()})</span>
            ) : (
              <>
                {s.columns.map((c) => `${FIELD_LABEL[c.field]} ← “${c.header}”`).join(" · ")}
                <span className="text-ink-3"> · {plural(s.rows, "fila", "filas")}</span>
              </>
            )}
          </div>
        ))}
      </Card>

      {a.newSlots.length > 0 && (
        <Card className="p-5">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={createSlots}
              onChange={(e) => setCreateSlots(e.target.checked)}
              className="mt-1 h-4 w-4 accent-black"
            />
            <span>
              <span className="font-medium">Crear {plural(a.newSlots.length, "turno que todavía no existe", "turnos que todavía no existen")}</span>
              <span className="block text-[13px] text-ink-3">
                Si no los creás, esas alumnas se importan sin turno fijo y se lo asignás después.
              </span>
            </span>
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {a.newSlots.map((s) => (
              <span key={s.key} className="rounded-full bg-paper-2 px-3 py-1 text-[13px]">
                {slotText(s)}–{s.end} · {CATEGORY_LABEL[s.category]} · {s.count} alumna{s.count === 1 ? "" : "s"}
              </span>
            ))}
          </div>
        </Card>
      )}

      {a.overCapacity.length > 0 && (
        <Notice>
          Ojo, estos turnos van a quedar con más alumnas que el cupo:{" "}
          {a.overCapacity.map((o) => `${slotText(o)} ${CATEGORY_LABEL[o.category]} (${o.total}/${o.capacity})`).join(", ")}.
          Se importan igual; podés ajustar el cupo en Turnos.
        </Notice>
      )}

      <div className="flex gap-1.5">
        {(
          [
            ["todas", `Todas ${a.rows.length}`],
            ["avisos", `Con avisos ${warn}`],
            ["fuera", `No se importan ${out}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={cx(
              "rounded-full border px-3.5 py-1.5 text-sm",
              filter === id ? "border-ink bg-ink text-paper" : "border-line-2 text-ink-2",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="text-left text-[12px] text-ink-3">
            <tr className="border-b border-line">
              <th className="px-4 py-2.5 font-normal">Fila</th>
              <th className="px-4 py-2.5 font-normal">Alumna</th>
              <th className="px-4 py-2.5 font-normal">Grupo</th>
              <th className="px-4 py-2.5 font-normal">Turno</th>
              <th className="px-4 py-2.5 font-normal">Contacto</th>
              <th className="px-4 py-2.5 font-normal">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((r) => (
              <Row key={`${r.sheet}-${r.line}`} r={r} multiSheet={multiSheet} createSlots={createSlots} />
            ))}
          </tbody>
        </table>
      </Card>

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper/95 p-3 shadow-lg backdrop-blur md:bottom-4">
        <button className={buttonClass("ghost")} onClick={onReset} disabled={pending}>
          Elegir otro archivo
        </button>
        <button className={buttonClass("primary")} onClick={onConfirm} disabled={pending || toImport === 0}>
          {pending ? "Importando…" : `Importar ${toImport} alumna${toImport === 1 ? "" : "s"}`}
        </button>
      </div>
    </div>
  );
}

function Row({ r, multiSheet, createSlots }: { r: ParsedRow; multiSheet: boolean; createSlots: boolean }) {
  const skip = r.status === "error" || r.status === "duplicado";
  return (
    <tr className={skip ? "text-ink-3" : ""}>
      <td className="whitespace-nowrap px-4 py-2.5 align-top text-[12px] text-ink-3">
        {multiSheet && `${r.sheet} · `}
        {r.line}
      </td>
      <td className="px-4 py-2.5 align-top">
        <div className={skip ? "" : "font-medium"}>{r.name || "—"}</div>
        {r.contactName && <div className="text-[12px] text-ink-3">Resp.: {r.contactName}</div>}
      </td>
      <td className="px-4 py-2.5 align-top">{CATEGORY_LABEL[r.category]}</td>
      <td className="px-4 py-2.5 align-top">
        {r.turnos.length
          ? r.turnos.map((t) => (
              <div key={t.key}>
                {slotText(t)}
                {!t.slotId && <span className="text-[12px] text-ink-3">{createSlots ? " (nuevo)" : " (sin crear)"}</span>}
              </div>
            ))
          : "—"}
      </td>
      <td className="px-4 py-2.5 align-top text-[13px]">
        {r.phone ? formatPhone(r.phone) : ""}
        {r.email && <div className="text-ink-3">{r.email}</div>}
      </td>
      <td className="px-4 py-2.5 align-top">
        <span
          className={cx(
            "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[12px]",
            r.status === "ok" && "bg-ok-bg text-ok",
            r.status === "aviso" && "bg-warn-bg text-warn",
            r.status === "error" && "bg-bad-bg text-bad",
            r.status === "duplicado" && "bg-paper-2 text-ink-3",
          )}
        >
          {{ ok: "Lista", aviso: "Con aviso", error: "Error", duplicado: "Se saltea" }[r.status]}
        </span>
        {r.messages.map((m) => (
          <div key={m} className="mt-1 max-w-64 text-[12px] text-ink-2">
            {m}
          </div>
        ))}
      </td>
    </tr>
  );
}
