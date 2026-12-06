"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { CATEGORY_LABEL, METHOD_LABEL, money } from "@/lib/format";
import { isLate, cuotaAmount } from "@/lib/fees";
import { capitalize, monthLabel, shortDate } from "@/lib/dates";
import { whatsappLink } from "@/lib/phone";
import { Card, Field, Notice, StatusChip, buttonClass, cx, inputBase, inputClass } from "@/components/ui";
import { CopyButton, Modal, Segmented, SubmitButton, keepValues } from "@/components/client";
import {
  confirmPayment, deletePayment, registerCuota, registerOther, rejectPayment, type ActionResult,
} from "./actions";
import type { RowVM } from "./types";

type Filter = "todas" | "deben" | "verificar" | "pagaron";
type Dialog = { kind: "register" | "verify" | "detail"; row: RowVM } | null;

function useCloseOnOk(state: ActionResult, onDone: () => void) {
  useEffect(() => {
    if (state.ok) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.at]);
}

export function PaymentsList({
  rows,
  monthKey,
  today,
  dueDay,
  recargo,
  reminders,
  debtorsText,
}: {
  rows: RowVM[];
  monthKey: string;
  today: string;
  dueDay: number;
  recargo: number;
  reminders: Record<string, string>;
  debtorsText: string;
}) {
  const [filter, setFilter] = useState<Filter>("todas");
  const [cat, setCat] = useState<string>("todas");
  const [q, setQ] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const counts = useMemo(() => {
    const inCat = rows.filter((r) => cat === "todas" || r.category === cat);
    return {
      todas: inCat.length,
      deben: inCat.filter((r) => r.state === "debe" || r.state === "vencido").length,
      verificar: inCat.filter((r) => r.state === "verificar").length,
      pagaron: inCat.filter((r) => r.state === "pagado").length,
    };
  }, [rows, cat]);

  const visible = useMemo(() => {
    const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    const nq = norm(q.trim());
    return rows.filter((r) => {
      if (cat !== "todas" && r.category !== cat) return false;
      if (filter === "deben" && !(r.state === "debe" || r.state === "vencido")) return false;
      if (filter === "verificar" && r.state !== "verificar") return false;
      if (filter === "pagaron" && r.state !== "pagado") return false;
      if (nq && !norm(`${r.name} ${r.slots}`).includes(nq)) return false;
      return true;
    });
  }, [rows, filter, cat, q]);

  const tabs: { id: Filter; label: string }[] = [
    { id: "todas", label: "Todas" },
    { id: "deben", label: "Deben" },
    { id: "verificar", label: "Por verificar" },
    { id: "pagaron", label: "Pagaron" },
  ];

  return (
    <section>
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={cx(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                filter === t.id ? "border-ink bg-ink text-paper" : "border-line-2 text-ink-2 hover:border-ink-3",
              )}
            >
              {t.label} <span className={filter === t.id ? "text-paper/70" : "text-ink-3"}>{counts[t.id]}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={cx(inputBase, "!h-10 w-auto pr-8 text-sm")} aria-label="Grupo">
            <option value="todas">Todos los grupos</option>
            <option value="adultos">Adultos</option>
            <option value="adolescentes">Adolescentes</option>
            <option value="ninos">Niños</option>
          </select>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar…"
            className={cx(inputBase, "!h-10 w-full min-w-0 flex-1 text-sm lg:w-56")}
            aria-label="Buscar alumna"
          />
        </div>
      </div>

      {filter === "deben" && counts.deben > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper-2 px-4 py-2.5 text-sm text-ink-2">
          <span>Copiá la lista para mandarla por WhatsApp o a la difusión.</span>
          <CopyButton text={debtorsText} label="Copiar lista de deudoras" />
        </div>
      )}

      <Card>
        {visible.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-3">
            {filter === "verificar" ? "No hay transferencias por verificar. ✨" : "No hay alumnas con este filtro."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,1.5fr)_150px_minmax(0,1fr)_auto]"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{r.name}</div>
                  <div className="truncate text-[13px] text-ink-3">
                    {r.slots || "Sin turno"} · {CATEGORY_LABEL[r.category]}
                  </div>
                </div>
                <div className="justify-self-end md:justify-self-start">
                  <StatusChip state={r.state} />
                </div>
                <div className="text-sm">
                  {r.pay ? (
                    <>
                      <span className="font-medium">{money(r.pay.amount)}</span>{" "}
                      <span className="text-ink-3">
                        · {METHOD_LABEL[r.pay.method]} · {shortDate(r.pay.paidOn)}
                      </span>
                    </>
                  ) : (
                    <span className="text-ink-3">{money(r.expected)}</span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  {(r.state === "debe" || r.state === "vencido") && (
                    <>
                      {r.phone && reminders[r.id] && (
                        <a
                          href={whatsappLink(r.phone, reminders[r.id])}
                          target="_blank"
                          rel="noreferrer"
                          className={buttonClass("ghost", "sm", "px-2")}
                          title="Recordar por WhatsApp"
                          aria-label={`Recordar a ${r.name} por WhatsApp`}
                        >
                          <WhatsIcon />
                        </a>
                      )}
                      <button className={buttonClass("secondary", "sm")} onClick={() => setDialog({ kind: "register", row: r })}>
                        Registrar pago
                      </button>
                    </>
                  )}
                  {r.state === "verificar" && (
                    <button className={buttonClass("primary", "sm")} onClick={() => setDialog({ kind: "verify", row: r })}>
                      Verificar
                    </button>
                  )}
                  {r.state === "pagado" && (
                    <button className={buttonClass("ghost", "sm")} onClick={() => setDialog({ kind: "detail", row: r })}>
                      Ver
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={dialog?.kind === "register"}
        onClose={close}
        title={dialog ? `Registrar pago · ${dialog.row.name}` : ""}
      >
        {dialog?.kind === "register" && (
          <RegisterForm row={dialog.row} monthKey={monthKey} today={today} dueDay={dueDay} recargo={recargo} onDone={close} />
        )}
      </Modal>
      <Modal open={dialog?.kind === "verify"} onClose={close} title={dialog ? `Verificar · ${dialog.row.name}` : ""}>
        {dialog?.kind === "verify" && <VerifyForm row={dialog.row} onDone={close} />}
      </Modal>
      <Modal open={dialog?.kind === "detail"} onClose={close} title={dialog ? dialog.row.name : ""}>
        {dialog?.kind === "detail" && <PaymentDetail row={dialog.row} monthKey={monthKey} onDone={close} />}
      </Modal>
    </section>
  );
}

function RegisterForm({
  row,
  monthKey,
  today,
  dueDay,
  recargo,
  onDone,
}: {
  row: RowVM;
  monthKey: string;
  today: string;
  dueDay: number;
  recargo: number;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(registerCuota, {});
  useCloseOnOk(state, onDone);
  const [paidOn, setPaidOn] = useState(today);
  const late = isLate(monthKey, dueDay, paidOn);
  const suggested = cuotaAmount(row.price, late, recargo);
  const [override, setOverride] = useState<string | null>(null);
  const amount = override ?? String(suggested);

  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <input type="hidden" name="studentId" value={row.id} />
      <input type="hidden" name="month" value={monthKey} />
      <p className="-mt-2 text-sm text-ink-2">
        Cuota de {monthLabel(monthKey)}
        {row.planName ? ` · ${row.planName}` : ""}
      </p>
      <Field label="¿Cómo pagó?">
        <Segmented
          name="method"
          defaultValue="efectivo"
          options={[
            { value: "efectivo", label: "Efectivo" },
            { value: "transferencia", label: "Transferencia" },
          ]}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto" hint={late && recargo > 0 ? `Incluye ${recargo}% de recargo` : undefined}>
          <input
            name="amount"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setOverride(e.target.value)}
            className={inputClass}
            required
          />
        </Field>
        <Field label="Fecha">
          <input name="paidOn" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} className={inputClass} required />
        </Field>
      </div>
      <Field label="Nota (opcional)">
        <input name="note" className={inputClass} placeholder="Ej: pagó la mitad, debe el resto" />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pending={pending} className="w-full">
        Registrar pago
      </SubmitButton>
    </form>
  );
}

function Receipt({ id, mime }: { id: string; mime: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!mime) return <Notice>La alumna no adjuntó comprobante.</Notice>;
  const src = `/comprobante/${id}`;
  return (
    <div className="space-y-2">
      {mime.startsWith("image/") && !failed ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-paper-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Comprobante" onError={() => setFailed(true)} className="mx-auto max-h-[45vh] w-auto object-contain" />
        </a>
      ) : (
        <a href={src} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", "w-full")}>
          Abrir comprobante (PDF)
        </a>
      )}
    </div>
  );
}

function VerifyForm({ row, onDone }: { row: RowVM; onDone: () => void }) {
  const [state, action] = useActionState(confirmPayment, {});
  const [rState, rAction] = useActionState(rejectPayment, {});
  useCloseOnOk(state, onDone);
  useCloseOnOk(rState, onDone);
  const [rejecting, setRejecting] = useState(false);
  const pay = row.pay!;
  return (
    <div className="space-y-4">
      <p className="-mt-2 text-sm text-ink-2">
        Informó un pago {pay.method === "efectivo" ? "en efectivo" : "por transferencia"} el {shortDate(pay.paidOn)}.
        {pay.amount !== row.expected && (
          <span className="text-warn"> El monto informado ({money(pay.amount)}) no coincide con la cuota ({money(row.expected)}).</span>
        )}
      </p>
      {pay.note && <Notice>“{pay.note}”</Notice>}
      <Receipt id={pay.id} mime={pay.receiptMime} />
      {!rejecting ? (
        <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={pay.id} />
          <Field label="Monto recibido">
            <input name="amount" inputMode="numeric" defaultValue={pay.amount} className={inputClass} />
          </Field>
          {state.error && <Notice tone="bad">{state.error}</Notice>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={buttonClass("danger")} onClick={() => setRejecting(true)}>
              Rechazar
            </button>
            <SubmitButton pendingText="Confirmando…">✓ Confirmar</SubmitButton>
          </div>
        </form>
      ) : (
        <form action={rAction} className="space-y-3">
          <input type="hidden" name="id" value={pay.id} />
          <Field label="Motivo (lo va a ver la alumna)">
            <input name="reason" className={inputClass} placeholder="Ej: no encontramos la transferencia" autoFocus />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={buttonClass("secondary")} onClick={() => setRejecting(false)}>
              Volver
            </button>
            <SubmitButton variant="danger" pendingText="Rechazando…">
              Rechazar pago
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}

function PaymentDetail({ row, monthKey, onDone }: { row: RowVM; monthKey: string; onDone: () => void }) {
  const [state, action] = useActionState(deletePayment, {});
  useCloseOnOk(state, onDone);
  const [confirming, setConfirming] = useState(false);
  const pay = row.pay!;
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-ink-3">Cuota</dt>
        <dd>{capitalize(monthLabel(monthKey))}</dd>
        <dt className="text-ink-3">Monto</dt>
        <dd>
          {money(pay.amount)}
          {pay.lateFee && <span className="text-ink-3"> (con recargo)</span>}
        </dd>
        <dt className="text-ink-3">Medio</dt>
        <dd>{METHOD_LABEL[pay.method]}</dd>
        <dt className="text-ink-3">Fecha</dt>
        <dd>{shortDate(pay.paidOn)}</dd>
        {pay.note && (
          <>
            <dt className="text-ink-3">Nota</dt>
            <dd>{pay.note}</dd>
          </>
        )}
      </dl>
      {pay.receiptMime && <Receipt id={pay.id} mime={pay.receiptMime} />}
      {!confirming ? (
        <button className={buttonClass("ghost", "sm", "text-bad")} onClick={() => setConfirming(true)}>
          Anular este pago
        </button>
      ) : (
        <form action={action} className="rounded-xl bg-bad-bg p-3 text-sm text-bad">
          <input type="hidden" name="id" value={pay.id} />
          <p className="mb-3">¿Seguro? El pago se borra y la alumna vuelve a figurar como deudora.</p>
          <div className="flex gap-2">
            <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setConfirming(false)}>
              No
            </button>
            <SubmitButton variant="danger" size="sm" pendingText="Anulando…">
              Sí, anular
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}

type SueltaPrices = { adultos: number; ninos: number };

export function OtherPaymentButton({ prices, today }: { prices: SueltaPrices; today: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={buttonClass("secondary", "sm")} onClick={() => setOpen(true)}>
        + Clase suelta
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Registrar cobro suelto">
        <OtherForm prices={prices} today={today} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function OtherForm({ prices, today, onDone }: { prices: SueltaPrices; today: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(registerOther, {});
  useCloseOnOk(state, onDone);
  const [kind, setKind] = useState("clase_suelta");
  const [group, setGroup] = useState<"adultos" | "ninos">("adultos");
  const [override, setOverride] = useState<string | null>(null);
  const suggested = kind === "clase_suelta" ? String(prices[group] || "") : "";
  const amount = override ?? suggested;
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <Field label="¿Quién pagó?">
        <input name="payer" className={inputClass} required autoFocus />
      </Field>
      <Field label="Concepto">
        <Segmented
          name="kind"
          defaultValue="clase_suelta"
          onChange={(v) => {
            setKind(v);
            setOverride(null);
          }}
          options={[
            { value: "clase_suelta", label: "Clase suelta" },
            { value: "otro", label: "Otro" },
          ]}
        />
      </Field>
      {kind === "clase_suelta" && (
        <Field label="Grupo">
          <Segmented
            name="group"
            defaultValue="adultos"
            onChange={(v) => {
              setGroup(v as "adultos" | "ninos");
              setOverride(null);
            }}
            options={[
              { value: "adultos", label: "Adultos / adolesc." },
              { value: "ninos", label: "Niños" },
            ]}
          />
        </Field>
      )}
      <Field label="¿Cómo pagó?">
        <Segmented
          name="method"
          defaultValue="efectivo"
          options={[
            { value: "efectivo", label: "Efectivo" },
            { value: "transferencia", label: "Transferencia" },
          ]}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto">
          <input
            name="amount"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setOverride(e.target.value)}
            className={inputClass}
            required
          />
        </Field>
        <Field label="Fecha">
          <input name="paidOn" type="date" defaultValue={today} className={inputClass} required />
        </Field>
      </div>
      <Field label="Nota (opcional)">
        <input name="note" className={inputClass} />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pending={pending} className="w-full">
        Registrar
      </SubmitButton>
    </form>
  );
}

export function OtherPaymentRow({ id, title, detail, amount }: { id: string; title: string; detail: string; amount: string }) {
  const [state, action] = useActionState(deletePayment, {});
  const [confirming, setConfirming] = useState(false);
  if (state.ok) return null;
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <div className="truncate font-medium">{title}</div>
        <div className="truncate text-[13px] text-ink-3">{detail}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-sm font-medium">{amount}</span>
        {confirming ? (
          <form action={action} className="flex gap-1">
            <input type="hidden" name="id" value={id} />
            <SubmitButton variant="danger" size="sm" pendingText="…">
              Anular
            </SubmitButton>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setConfirming(false)}>
              No
            </button>
          </form>
        ) : (
          <button className={buttonClass("ghost", "sm", "px-2 text-ink-3")} onClick={() => setConfirming(true)} aria-label="Anular">
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

function WhatsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.3-.6-.5-1-1.1-1.3-1.7-.1-.2 0-.4.1-.5l.4-.5.3-.4v-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.6.6-.9 1.3-.9 2.1 0 .9.4 1.8 1 2.6 1.2 1.7 2.7 3 4.6 3.7.6.2 1.1.3 1.6.4.6.1 1.2 0 1.7-.3.4-.3.7-.7.8-1.2.1-.4.1-.7 0-.8l-.2-.1z" />
    </svg>
  );
}
