"use client";

import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import { CircleLogo, useBrand } from "@/components/brand";
import { Field, Notice, buttonClass, cx, inputClass } from "@/components/ui";
import { SubmitButton, keepValues } from "@/components/client";
import { deleteLogo, saveEncuadre, saveLogo, saveMarca } from "./marca-actions";
import type { FormState } from "./actions";

const PRESETS = [
  ["#161616", "Negro"],
  ["#5b3a29", "Barro"],
  ["#a0522d", "Terracota"],
  ["#6b7456", "Oliva"],
  ["#2f4858", "Azul pizarra"],
  ["#7a4b6b", "Ciruela"],
  ["#c9b79c", "Arena"],
] as const;

/** Mismo cálculo que en el servidor: texto claro u oscuro sobre el color */
function onColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return 0.93 / (L + 0.05) >= (L + 0.05) / 0.058 ? "#f3f1ec" : "#151515";
}

/** Achica el logo a 512 px como máximo, en PNG (mantiene el fondo transparente) */
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 400_000) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
    return blob ? new File([blob], "logo.png", { type: "image/png" }) : file;
  } catch {
    return file;
  }
}

function Status({ state }: { state: FormState }) {
  if (state.error) return <Notice tone="bad">{state.error}</Notice>;
  if (state.ok) return <p className="text-sm text-ok">Guardado ✓</p>;
  return null;
}

export function MarcaForm() {
  const b = useBrand();
  const [state, action, pending] = useActionState(saveMarca, {});
  const [v, setV] = useState({ nombre: b.nombre === "Mi taller" ? "" : b.nombre, texto: b.marcaTexto === b.nombre ? "" : b.marcaTexto, sobre: b.sobretexto, color: b.color });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value }));
  const fg = onColor(v.color);
  const shown = v.texto || v.nombre || "Mi taller";

  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      {/* Vista previa del encabezado */}
      <div className="flex h-14 items-center justify-between rounded-xl px-4" style={{ background: v.color, color: fg }} aria-hidden>
        {b.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.logoUrl} alt="" className="h-9 w-auto object-contain" />
        ) : (
          <span className="relative whitespace-nowrap font-serif text-[22px] leading-none">
            {v.sobre && (
              <span className="absolute -top-[0.42em] right-[0.32em] font-display text-[0.24em] font-medium uppercase tracking-[0.25em]">
                {v.sobre}
              </span>
            )}
            {shown}
          </span>
        )}
        <span className="rounded-full px-3 py-1 text-[13px] font-medium" style={{ background: fg, color: v.color }}>
          Pagos
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre del taller" hint="Se usa en los mensajes: “la app de …”">
          <input name="taller_nombre" value={v.nombre} onChange={set("nombre")} maxLength={40} required className={inputClass} />
        </Field>
        <Field label="Frase de la pantalla de ingreso" hint="Opcional. Ej.: clases de cerámica · Palermo">
          <input name="taller_bajada" defaultValue={b.bajada} maxLength={60} className={inputClass} />
        </Field>
        <Field label="Logo en texto" hint="Si no subís una imagen. Vacío = el nombre">
          <input name="marca_texto" value={v.texto} onChange={set("texto")} maxLength={24} className={inputClass} />
        </Field>
        <Field label="Texto chico arriba del logo" hint="Opcional. Ej.: taller, estudio">
          <input name="marca_sobretexto" value={v.sobre} onChange={set("sobre")} maxLength={16} className={inputClass} />
        </Field>
      </div>

      <Field label="Color">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map(([hex, label]) => (
            <button
              key={hex}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => setV((o) => ({ ...o, color: hex }))}
              className={cx("h-8 w-8 rounded-full border border-line", v.color === hex && "ring-2 ring-ink ring-offset-2 ring-offset-paper")}
              style={{ background: hex }}
            />
          ))}
          <label className="ml-1 flex items-center gap-2 text-[13px] text-ink-3">
            <input type="color" name="color_marca" value={v.color} onChange={set("color")} className="h-8 w-10 cursor-pointer rounded border border-line bg-paper" />
            otro
          </label>
        </div>
      </Field>

      <Status state={state} />
      <SubmitButton pending={pending} size="sm">Guardar marca</SubmitButton>
    </form>
  );
}

export function LogoForm() {
  const b = useBrand();
  const [state, action, pending] = useActionState(saveLogo, {});
  const [removing, startRemove] = useTransition();
  const [removed, setRemoved] = useState<FormState | null>(null);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-3 border-t border-line pt-4">
      <p className="text-sm font-medium">Logo en imagen (opcional)</p>
      <p className="-mt-2 text-[13px] text-ink-3">
        PNG con fondo transparente queda mejor. Se ve en el encabezado y dentro del círculo de la pantalla de ingreso.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = input.current?.files?.[0];
          if (!f) return;
          const fd = new FormData();
          fd.set("logo", await shrink(f));
          startTransition(() => action(fd));
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <input ref={input} type="file" name="logo" accept="image/png,image/jpeg,image/webp" required className="max-w-full text-sm" />
        <SubmitButton pending={pending} size="sm">Subir logo</SubmitButton>
        {b.logoUrl && (
          <button
            type="button"
            disabled={removing}
            className={buttonClass("ghost", "sm")}
            onClick={() => startRemove(async () => setRemoved(await deleteLogo()))}
          >
            {removing ? "Quitando…" : "Quitar logo"}
          </button>
        )}
      </form>
      <Status state={removed ?? state} />
      {b.logoUrl && <Encuadre key={b.logoUrl} />}
    </div>
  );
}

/** Ubicar el logo dentro del círculo: se arrastra para moverlo y se elige el tamaño */
function Encuadre() {
  const b = useBrand();
  const [fit, setFit] = useState(b.logoFit);
  const [res, setRes] = useState<FormState | null>(null);
  const [saving, startSave] = useTransition();
  const drag = useRef<{ px: number; py: number; x: number; y: number; size: number } | null>(null);
  const SIZE = 168;
  const clamp = (n: number) => Math.max(-50, Math.min(50, n));
  const change = (f: typeof fit) => {
    setRes(null);
    setFit(f);
  };

  return (
    <div className="rounded-xl border border-line p-4">
      <p className="text-sm font-medium">Ubicar el logo en el círculo</p>
      <p className="mb-3 text-[13px] text-ink-3">Arrastralo para moverlo y usá la barra para el tamaño.</p>
      <div className="flex flex-wrap items-center gap-5">
        <div
          role="img"
          aria-label="Vista previa del logo en el círculo"
          className="relative shrink-0 cursor-grab touch-none overflow-hidden rounded-full bg-charcoal active:cursor-grabbing"
          style={{ width: SIZE, height: SIZE }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, x: fit.x, y: fit.y, size: SIZE };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            change({
              ...fit,
              x: clamp(d.x + ((e.clientX - d.px) / d.size) * 100),
              y: clamp(d.y + ((e.clientY - d.py) / d.size) * 100),
            });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <CircleLogo src={b.logoUrl!} fit={fit} />
        </div>
        <div className="min-w-[180px] flex-1 space-y-3">
          <label className="block text-[13px] text-ink-2">
            Tamaño
            <input
              type="range"
              min={20}
              max={250}
              value={fit.zoom}
              onChange={(e) => change({ ...fit, zoom: Number(e.target.value) })}
              className="mt-1 block w-full accent-ink"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => change({ ...fit, x: 0, y: 0 })}>
              Centrar
            </button>
            <button
              type="button"
              disabled={saving}
              className={buttonClass("primary", "sm")}
              onClick={() => startSave(async () => setRes(await saveEncuadre(fit)))}
            >
              {saving ? "Guardando…" : "Guardar ubicación"}
            </button>
          </div>
          {res && <Status state={res} />}
        </div>
      </div>
    </div>
  );
}
