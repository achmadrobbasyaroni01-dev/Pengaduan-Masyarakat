"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import Labeled from "@/components/ui/Labeled";
import { inputClass } from "@/components/ui/fields";
import ActionForm from "./ActionForm";

type Division = { id: string; name: string };
type Petugas = { id: string; full_name: string; division_id: string | null };

export default function AssignForm({
  action,
  id,
  divisions,
  petugas,
  today,
  defaultDue,
  maxDue,
  defaults,
  isReassign,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  id: string;
  divisions: Division[];
  petugas: Petugas[];
  today: string;
  defaultDue: string;
  /** Batas tenggat untuk masalah ringan (14 hari kerja). Kosong untuk masalah berat. */
  maxDue: string | null;
  defaults: { division: string; petugas: string; due: string; instruction: string };
  isReassign: boolean;
}) {
  const [division, setDivision] = useState(defaults.division);
  const options = petugas.filter((p) => !division || p.division_id === division);

  return (
    <ActionForm
      action={action}
      submitLabel={isReassign ? "Simpan penugasan ulang" : "Tugaskan"}
      confirmMessage={isReassign ? "Ganti penugasan pengaduan ini?" : undefined}
    >
      <input type="hidden" name="id" value={id} />
      <Labeled id="division_id" label="Divisi">
        <select
          id="division_id"
          name="division_id"
          value={division}
          onChange={(e) => setDivision(e.target.value)}
          required
          className={inputClass}
        >
          <option value="" disabled>
            Pilih divisi
          </option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </Labeled>
      <Labeled
        id="petugas_id"
        label="Petugas"
        hint={division && options.length === 0 ? "Belum ada petugas aktif di divisi ini." : undefined}
      >
        <select
          id="petugas_id"
          name="petugas_id"
          defaultValue={defaults.petugas}
          key={division}
          required
          className={inputClass}
        >
          <option value="" disabled>
            Pilih petugas
          </option>
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </select>
      </Labeled>
      <Labeled
        id="due_date"
        label="Tenggat penyelesaian"
        hint={
          maxDue
            ? "Masalah ringan: paling lambat 14 hari kerja sejak penugasan."
            : "Masalah berat: tenggat khusus, alasannya sudah dicatat saat menentukan tingkat."
        }
      >
        <input
          id="due_date"
          name="due_date"
          type="date"
          min={today}
          max={maxDue ?? undefined}
          defaultValue={defaults.due || defaultDue}
          required
          className={inputClass}
        />
      </Labeled>
      <Labeled id="instruction" label="Instruksi untuk petugas" hint="Hanya terlihat oleh admin dan petugas.">
        <textarea
          id="instruction"
          name="instruction"
          rows={3}
          defaultValue={defaults.instruction}
          required
          className={inputClass}
        />
      </Labeled>
    </ActionForm>
  );
}
