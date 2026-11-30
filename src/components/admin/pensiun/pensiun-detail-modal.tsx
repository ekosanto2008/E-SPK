"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PppkRecord } from "@/components/admin/pppk/types";
import {
  formatBirthDateShort,
  getBirthDateFromNip,
  getPensionDate,
  calculateAge,
  BATAS_USIA_PENSIUN,
} from "@/components/admin/pppk/utils";
import { formatIndonesianDate } from "@/utils/spk-date-formatter";

interface PensiunDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pppk: PppkRecord | null;
}

export default function PensiunDetailModal({
  open,
  onOpenChange,
  pppk,
}: PensiunDetailModalProps) {
  if (!pppk) return null;

  const birthDate = getBirthDateFromNip(pppk.nip, pppk.tanggal_lahir);
  const currentAge = calculateAge(birthDate);
  const pensionDate = getPensionDate(birthDate, BATAS_USIA_PENSIUN);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="text-xl">📋</span>
            <DialogTitle>Detail Arsip Pegawai Pensiun</DialogTitle>
          </div>
          <DialogDescription>
            Informasi lengkap pegawai PPPK yang telah mencapai Batas Usia Pensiun (58 Tahun).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Header Identitas */}
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 dark:border-red-900/40 dark:bg-red-950/20 flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">
                {pppk.nama}
              </h3>
              <p className="font-mono text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                NIP: {pppk.nip}
              </p>
            </div>
            <span className="inline-flex rounded-full bg-red-100 text-red-800 border border-red-300 px-2.5 py-0.5 text-xs font-bold">
              Purna Tugas ({currentAge ?? 58} Th)
            </span>
          </div>

          {/* Grid Informasi Pensiun & Usia */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/60 p-3">
              <span className="text-gray-500 block">Tanggal Lahir (NIP)</span>
              <strong className="text-gray-800 dark:text-gray-200 text-sm mt-0.5 block">
                {formatBirthDateShort(birthDate)}
              </strong>
              {pppk.tempat_lahir && (
                <span className="text-[11px] text-gray-400">
                  Tempat: {pppk.tempat_lahir}
                </span>
              )}
            </div>

            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/60 p-3">
              <span className="text-gray-500 block">Tanggal Capai BUP (58 Th)</span>
              <strong className="text-red-600 dark:text-red-400 text-sm mt-0.5 block">
                {pensionDate
                  ? formatIndonesianDate(pensionDate.toISOString().split("T")[0])
                  : "-"}
              </strong>
              <span className="text-[11px] text-gray-400">
                Batas Usia Pensiun Resmi
              </span>
            </div>
          </div>

          {/* Data Kedinasan */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-2.5 text-xs">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300 text-xs uppercase tracking-wider">
              Data Penugasan &amp; Administrasi
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-400 block text-[11px]">Jabatan:</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">
                  {pppk.jabatan || "-"}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">Unit Kerja:</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">
                  {pppk.unit_kerja || "-"}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">Pendidikan:</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">
                  {pppk.pendidikan || "-"}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">Profil:</span>
                <Badge variant="light" color={pppk.profil_lengkap ? "success" : "gray"}>
                  {pppk.profil_lengkap ? "Lengkap" : "Belum"}
                </Badge>
              </div>
            </div>

            {pppk.alamat && (
              <div className="pt-1.5 border-t border-gray-100 dark:border-gray-800">
                <span className="text-gray-400 block text-[11px]">Alamat Domisili:</span>
                <span className="text-gray-700 dark:text-gray-300">
                  {pppk.alamat}
                </span>
              </div>
            )}
          </div>

          {/* Riwayat Kontrak Terakhir */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-2 text-xs">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300 text-xs uppercase tracking-wider">
              Masa Kontrak Terakhir
            </h4>
            <p className="text-gray-600 dark:text-gray-300 text-xs">
              Masa kerja:{" "}
              <strong>
                {pppk.kontrak_mulai ? formatIndonesianDate(pppk.kontrak_mulai) : "-"}
              </strong>{" "}
              s.d.{" "}
              <strong>
                {pppk.kontrak_selesai ? formatIndonesianDate(pppk.kontrak_selesai) : "-"}
              </strong>
            </p>
            {pppk.spk?.batch?.nomor_surat && (
              <p className="text-[11px] font-mono text-gray-400">
                No. SPK Terakhir: {pppk.spk.batch.nomor_surat}
              </p>
            )}
          </div>

          {/* Keterangan Regulasi */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200 leading-relaxed">
            ℹ️ <strong>Status Purna Tugas:</strong> Pegawai yang telah mencapai batas usia pensiun (58 tahun) tidak dapat diterbitkan Surat Perjanjian Kerja (SPK) perpanjangan baru. Data ini disimpan sebagai arsip permanen instansi.
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
