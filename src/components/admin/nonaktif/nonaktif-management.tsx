"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { ArchiveIcon, EyeIcon, GearIcon, SearchIcon, UsersIcon } from "@/icons";
import { useMemo, useState } from "react";
import EditStatusModal from "@/components/admin/pppk/edit-status-modal";
import type { PppkRecord } from "@/components/admin/pppk/types";
import {
  calculateAge,
  formatBirthDateShort,
  getBirthDateFromNip,
  getPegawaiStatusBadge,
  isPegawaiNonAktif,
} from "@/components/admin/pppk/utils";
import { formatIndonesianDate } from "@/utils/spk-date-formatter";
import PensiunDetailModal from "@/components/admin/pensiun/pensiun-detail-modal";

interface NonaktifManagementProps {
  initialRecords: PppkRecord[];
  onRefresh: () => void;
}

type SortField = "nip" | "nama" | "umur" | "status" | null;
type SortOrder = "asc" | "desc";

export default function NonaktifManagement({
  initialRecords,
  onRefresh,
}: NonaktifManagementProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("umur");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [selectedPppk, setSelectedPppk] = useState<PppkRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditStatusOpen, setIsEditStatusOpen] = useState(false);

  // Saring khusus personel non-aktif (pensiun, resign, atau meninggal)
  const nonAktifRecords = useMemo(() => {
    return initialRecords.filter((r) => isPegawaiNonAktif(r));
  }, [initialRecords]);

  // Statistik per kategori non-aktif
  const stats = useMemo(() => {
    let pensiun = 0;
    let resign = 0;
    let meninggal = 0;

    nonAktifRecords.forEach((r) => {
      const badge = getPegawaiStatusBadge(r);
      if (badge.status === "pensiun") pensiun++;
      else if (badge.status === "resign") resign++;
      else if (badge.status === "meninggal") meninggal++;
    });

    return {
      total: nonAktifRecords.length,
      pensiun,
      resign,
      meninggal,
    };
  }, [nonAktifRecords]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder(field === "umur" ? "desc" : "asc");
    }
  };

  const filteredAndSorted = useMemo(() => {
    const list = nonAktifRecords.filter((r) => {
      const matchSearch =
        r.nip.toLowerCase().includes(search.toLowerCase()) ||
        r.nama.toLowerCase().includes(search.toLowerCase()) ||
        (r.unit_kerja && r.unit_kerja.toLowerCase().includes(search.toLowerCase()));

      if (!matchSearch) return false;

      const badge = getPegawaiStatusBadge(r);
      if (statusFilter !== "all" && badge.status !== statusFilter) {
        return false;
      }

      return true;
    });

    if (sortField) {
      list.sort((a, b) => {
        if (sortField === "umur") {
          const ageA = calculateAge(getBirthDateFromNip(a.nip, a.tanggal_lahir)) ?? -1;
          const ageB = calculateAge(getBirthDateFromNip(b.nip, b.tanggal_lahir)) ?? -1;
          return sortOrder === "asc" ? ageA - ageB : ageB - ageA;
        }

        if (sortField === "nama") {
          return sortOrder === "asc"
            ? a.nama.localeCompare(b.nama)
            : b.nama.localeCompare(a.nama);
        }

        if (sortField === "nip") {
          return sortOrder === "asc"
            ? a.nip.localeCompare(b.nip)
            : b.nip.localeCompare(a.nip);
        }

        if (sortField === "status") {
          const stA = getPegawaiStatusBadge(a).status;
          const stB = getPegawaiStatusBadge(b).status;
          return sortOrder === "asc" ? stA.localeCompare(stB) : stB.localeCompare(stA);
        }

        return 0;
      });
    }

    return list;
  }, [nonAktifRecords, search, statusFilter, sortField, sortOrder]);

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <span className="ms-1 text-gray-400 opacity-60 text-xs">↕</span>;
    }
    return (
      <span className="ms-1 text-brand-600 dark:text-brand-400 font-bold text-xs">
        {sortOrder === "asc" ? "▲" : "▼"}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Tidak Aktif */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Total PPPK Tidak Aktif
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats.total} <span className="text-xs font-normal text-gray-400">Personel</span>
              </h3>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              <ArchiveIcon className="size-5" />
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2.5">
            Arsip terisolasi dari pembuatan SPK
          </p>
        </div>

        {/* Pensiun */}
        <div
          onClick={() => setStatusFilter(statusFilter === "pensiun" ? "all" : "pensiun")}
          className={`rounded-2xl border p-5 transition cursor-pointer ${
            statusFilter === "pensiun"
              ? "border-red-400 bg-red-50/80 ring-2 ring-red-400/20 dark:bg-red-950/30"
              : "border-red-100 bg-red-50/40 hover:bg-red-50/70 dark:border-red-900/30 dark:bg-red-950/15"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-red-800 dark:text-red-300">
                Pensiun (BUP 58 Th)
              </p>
              <h3 className="text-2xl font-bold text-red-950 dark:text-red-100 mt-1">
                {stats.pensiun} <span className="text-xs font-normal text-gray-500">Personel</span>
              </h3>
            </div>
            <span className="text-xl">⛔</span>
          </div>
          <p className="text-[11px] text-red-700/80 dark:text-red-300/80 mt-2.5">
            Telah mencapai batas usia pensiun
          </p>
        </div>

        {/* Resign */}
        <div
          onClick={() => setStatusFilter(statusFilter === "resign" ? "all" : "resign")}
          className={`rounded-2xl border p-5 transition cursor-pointer ${
            statusFilter === "resign"
              ? "border-orange-400 bg-orange-50/80 ring-2 ring-orange-400/20 dark:bg-orange-950/30"
              : "border-orange-100 bg-orange-50/40 hover:bg-orange-50/70 dark:border-orange-900/30 dark:bg-orange-950/15"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-800 dark:text-orange-300">
                Resign (Keluar)
              </p>
              <h3 className="text-2xl font-bold text-orange-950 dark:text-orange-100 mt-1">
                {stats.resign} <span className="text-xs font-normal text-gray-500">Personel</span>
              </h3>
            </div>
            <span className="text-xl">🟠</span>
          </div>
          <p className="text-[11px] text-orange-700/80 dark:text-orange-300/80 mt-2.5">
            Mengundurkan diri / berhenti
          </p>
        </div>

        {/* Meninggal */}
        <div
          onClick={() => setStatusFilter(statusFilter === "meninggal" ? "all" : "meninggal")}
          className={`rounded-2xl border p-5 transition cursor-pointer ${
            statusFilter === "meninggal"
              ? "border-gray-500 bg-gray-100 ring-2 ring-gray-400/20 dark:bg-gray-800"
              : "border-gray-200 bg-gray-50/60 hover:bg-gray-100/60 dark:border-gray-800 dark:bg-gray-900/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Meninggal Dunia
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                {stats.meninggal} <span className="text-xs font-normal text-gray-500">Personel</span>
              </h3>
            </div>
            <span className="text-xl">⚫</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-2.5">
            Wafat / Gugur dalam dinas
          </p>
        </div>
      </div>

      {/* Banner Informasi & Arah Navigasi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">📋</span>
          <div>
            <p className="font-semibold text-gray-800 dark:text-gray-200">
              Data Arsip Pegawai Tidak Aktif
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Pegawai berstatus Pensiun, Resign, atau Meninggal Dunia tidak dapat diterbitkan SPK baru dan dipisahkan dari daftar aktif.
            </p>
          </div>
        </div>

        <Link href="/admin/pppk">
          <Button size="sm" variant="outline" className="shrink-0 text-xs h-8">
            <UsersIcon className="size-3.5 me-1.5" />
            Kembali ke Pegawai Aktif
          </Button>
        </Link>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative w-full max-w-xs">
              <Input
                placeholder="Cari NIP, Nama, Unit Kerja..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
              />
              <SearchIcon className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <option value="all">Semua Kategori Non-Aktif ({nonAktifRecords.length})</option>
              <option value="pensiun">⛔ Pensiun ({stats.pensiun})</option>
              <option value="resign">🟠 Resign ({stats.resign})</option>
              <option value="meninggal">⚫ Meninggal ({stats.meninggal})</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 dark:bg-white/2">
                <TableCell className="w-12 text-center font-semibold">No</TableCell>
                <TableCell
                  onClick={() => handleSort("nip")}
                  className="cursor-pointer font-semibold select-none hover:text-brand-600 transition"
                >
                  NIP {renderSortIndicator("nip")}
                </TableCell>
                <TableCell
                  onClick={() => handleSort("nama")}
                  className="cursor-pointer font-semibold select-none hover:text-brand-600 transition"
                >
                  Nama Pegawai {renderSortIndicator("nama")}
                </TableCell>
                <TableCell
                  onClick={() => handleSort("status")}
                  className="cursor-pointer font-semibold select-none hover:text-brand-600 transition"
                >
                  Status Non-Aktif {renderSortIndicator("status")}
                </TableCell>
                <TableCell
                  onClick={() => handleSort("umur")}
                  className="cursor-pointer font-semibold select-none hover:text-brand-600 transition"
                >
                  Umur (NIP) {renderSortIndicator("umur")}
                </TableCell>
                <TableCell className="font-semibold">Keterangan / Tanggal</TableCell>
                <TableCell className="font-semibold">Unit Kerja Terakhir</TableCell>
                <TableCell className="font-semibold text-center">Aksi</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <span className="text-3xl">📁</span>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                        {search || statusFilter !== "all"
                          ? "Tidak ada data pegawai yang sesuai dengan filter."
                          : "Belum ada pegawai dengan status tidak aktif."}
                      </p>
                      <p className="text-xs text-gray-400 max-w-md">
                        {search || statusFilter !== "all"
                          ? "Coba sesuaikan kata kunci pencarian atau opsi kategori."
                          : "Seluruh personel PPPK saat ini masih berstatus dinas aktif."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSorted.map((row, index) => {
                  const birthDate = getBirthDateFromNip(row.nip, row.tanggal_lahir);
                  const age = calculateAge(birthDate);
                  const statusInfo = getPegawaiStatusBadge(row);

                  return (
                    <TableRow key={row.id} className="hover:bg-gray-50/50 dark:hover:bg-white/2">
                      <TableCell className="text-center font-mono text-xs text-gray-400">
                        {index + 1}
                      </TableCell>

                      <TableCell>
                        <span className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
                          {row.nip}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white block">
                            {row.nama}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            {row.jabatan || "PPPK"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div>
                          <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                            {age !== null ? `${age} tahun` : "-"}
                          </span>
                          <p className="text-[11px] text-gray-400">
                            Lahir: {formatBirthDateShort(birthDate)}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="max-w-[180px]">
                          {row.tanggal_status && (
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 block font-medium">
                              Tgl: {formatIndonesianDate(row.tanggal_status)}
                            </span>
                          )}
                          {row.catatan_status ? (
                            <p className="text-[11px] text-gray-600 dark:text-gray-300 truncate" title={row.catatan_status}>
                              {row.catatan_status}
                            </p>
                          ) : (
                            <span className="text-[11px] text-gray-400 italic">-</span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="text-xs text-gray-600 dark:text-gray-300">
                          {row.unit_kerja || "-"}
                        </span>
                      </TableCell>

                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs text-gray-600 hover:text-gray-900 dark:text-gray-300"
                            onClick={() => {
                              setSelectedPppk(row);
                              setIsDetailOpen(true);
                            }}
                            title="Lihat Detail Profil"
                          >
                            <EyeIcon className="size-3.5 me-1" />
                            Detail
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs text-brand-600 border-brand-200 hover:bg-brand-50 dark:border-brand-800 dark:text-brand-400"
                            onClick={() => {
                              setSelectedPppk(row);
                              setIsEditStatusOpen(true);
                            }}
                            title="Ubah Status Kepegawaian"
                          >
                            <GearIcon className="size-3.5 me-1" />
                            Status
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Modal Detail */}
      <PensiunDetailModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        pppk={selectedPppk}
      />

      {/* Modal Edit Status Kepegawaian */}
      <EditStatusModal
        open={isEditStatusOpen}
        onOpenChange={setIsEditStatusOpen}
        pppk={selectedPppk}
        onSuccess={onRefresh}
      />
    </div>
  );
}
