"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import type { PegawaiStatus, PppkRecord } from "./types";
import { getPegawaiStatusBadge } from "./utils";

interface EditStatusModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pppk: PppkRecord | null;
  onSuccess: () => void;
}

export default function EditStatusModal({
  open,
  onOpenChange,
  pppk,
  onSuccess,
}: EditStatusModalProps) {
  const [status, setStatus] = useState<PegawaiStatus>("aktif");
  const [tanggalStatus, setTanggalStatus] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open && pppk) {
      const currentBadge = getPegawaiStatusBadge(pppk);
      setStatus(currentBadge.status);
      setTanggalStatus(
        pppk.tanggal_status || new Date().toISOString().split("T")[0]
      );
      setCatatan(pppk.catatan_status || "");
      setErrorMsg(null);
    }
  }, [open, pppk]);

  if (!pppk) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/pppk/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pppk_id: pppk.id,
          status_pegawai: status,
          tanggal_status: tanggalStatus,
          catatan_status: catatan,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal memperbarui status pegawai");
      }

      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal memperbarui status pegawai");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="text-xl">⚙️</span>
              <DialogTitle>Ubah Status Kepegawaian</DialogTitle>
            </div>
            <DialogDescription>
              Atur status kedinasan personel PPPK (Aktif, Pensiun, Resign, atau Meninggal).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {errorMsg && (
              <Alert variant="destructive" className="p-3 text-xs">
                {errorMsg}
              </Alert>
            )}

            {/* Identitas Singkat Personel */}
            <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
              <span className="text-sm font-bold text-gray-900 dark:text-white block">
                {pppk.nama}
              </span>
              <span className="text-xs font-mono text-gray-500">
                NIP: {pppk.nip} &bull; {pppk.jabatan || "PPPK"}
              </span>
            </div>

            {/* Pilihan Status */}
            <Field>
              <FieldLabel className="mb-1.5 block font-semibold text-xs">
                Status Kepegawaian <span className="text-red-500">*</span>
              </FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStatus("aktif")}
                  className={`rounded-xl border p-2.5 text-xs font-medium text-start transition cursor-pointer ${
                    status === "aktif"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 ring-2 ring-emerald-500/20 font-bold"
                      : "border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  }`}
                >
                  <span className="block text-sm mb-0.5">🟢 Aktif</span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-normal">
                    Pegawai aktif berdinas normal
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatus("pensiun")}
                  className={`rounded-xl border p-2.5 text-xs font-medium text-start transition cursor-pointer ${
                    status === "pensiun"
                      ? "border-red-500 bg-red-50 text-red-950 dark:bg-red-950/40 dark:text-red-200 ring-2 ring-red-500/20 font-bold"
                      : "border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  }`}
                >
                  <span className="block text-sm mb-0.5">⛔ Pensiun</span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-normal">
                    Mencapai Batas Usia Pensiun
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatus("resign")}
                  className={`rounded-xl border p-2.5 text-xs font-medium text-start transition cursor-pointer ${
                    status === "resign"
                      ? "border-orange-500 bg-orange-50 text-orange-950 dark:bg-orange-950/40 dark:text-orange-200 ring-2 ring-orange-500/20 font-bold"
                      : "border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  }`}
                >
                  <span className="block text-sm mb-0.5">🟠 Resign</span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-normal">
                    Mengundurkan diri
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatus("meninggal")}
                  className={`rounded-xl border p-2.5 text-xs font-medium text-start transition cursor-pointer ${
                    status === "meninggal"
                      ? "border-gray-600 bg-gray-100 text-gray-950 dark:bg-gray-800 dark:text-gray-100 ring-2 ring-gray-400/20 font-bold"
                      : "border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  }`}
                >
                  <span className="block text-sm mb-0.5">⚫ Meninggal</span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-normal">
                    Gugur / Meninggal dunia
                  </span>
                </button>
              </div>
            </Field>

            {/* Tanggal Penetapan Status */}
            <Field>
              <FieldLabel className="mb-1 block text-xs">
                Tanggal Penetapan Status
              </FieldLabel>
              <Input
                type="date"
                value={tanggalStatus}
                onChange={(e) => setTanggalStatus(e.target.value)}
              />
            </Field>

            {/* Catatan / Keterangan */}
            <Field>
              <FieldLabel className="mb-1 block text-xs">
                Keterangan / Nomor Surat SK (Opsional)
              </FieldLabel>
              <Input
                placeholder="Contoh: SK Kadisminpersal No. KEP/12/X/2026"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
              />
            </Field>

            {/* Info Efek Pemindahan */}
            {status !== "aktif" ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200 leading-relaxed">
                ℹ️ Pegawai dengan status <strong>{status.toUpperCase()}</strong> akan otomatis dialihkan ke menu <strong>PPPK Tidak Aktif</strong> dan tidak akan muncul di daftar centang pembuatan SPK baru.
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200 leading-relaxed">
                ℹ️ Pegawai akan kembali aktif dan muncul di daftar <strong>Data PPPK &amp; Kontrak</strong>.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
