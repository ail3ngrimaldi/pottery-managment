"use client";

import { useState } from "react";
import { Modal } from "@/components/client";
import { buttonClass } from "@/components/ui";
import { SlotForm } from "./slot-form";

export function NewSlotButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={buttonClass("primary")} onClick={() => setOpen(true)}>
        + Nuevo turno
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo turno">
        <SlotForm initial={{ category: "adultos", weekday: 1, start: "18:00", end: "20:00", capacity: 10, active: true }} />
      </Modal>
    </>
  );
}
