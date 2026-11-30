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
import { ArchiveIcon, EyeIcon, SearchIcon, UsersIcon } from "@/icons";
import { useMemo, useState } from "react";
import type { PppkRecord } from "@/components/admin/pppk/types";
import {
  calculateAge,
  formatBirthDateShort,
  getBirthDateFromNip,
  getPensionDate,
  BATAS_USIA_PENSIUN,
} from "@/components/admin/pppk/utils";
import { formatIndonesianDate } from "@/utils/spk-date-formatter";
import PensiunDetailModal from "./pensiun-detail-modal";

interface PensiunManagementProps {
  initialRecords: PppkRecord[];
  onRefresh: () => void;
}

type SortField = "nip" | "nama" | "umur" | "pensiun_date" | null;
type SortOrder = "asc" | "desc";

export default function PensiunManagement({
  initialRecords,
}: PensiunManagementProps) {
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("umur");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [selectedPppk, setSelectedPppk] = useState<PppkRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Filter khusus pegawai yang telah mencapai atau melebihi Batas Usia Pensiun (58 tahun)
  const retiredRecords = useMemo(() => {
    return initialRecords.filter((r) => {
      const birthDate = getBirthDateFromNip(r.nip, r.tanggal_lahir);
      const age = calculateAge(birthDate);
      return age !== null && age >= BATAS_USIA_PENSIUN;
    });
  }, [initialRecords]);

  // Statistik pegawai pensiun
  const stats = useMemo(() => {
    const currentYear = new Date().getFullYear();
    let retiredThisYear = 0;

    retiredRecords.forEach((r) => {
      const birthDate = getBirthDateFromNip(r.nip, r.tanggal_lahir);
      const pDate = getPensionDate(birthDate, BATAS_USIA_PENSIUN);
      if (pDate && pDate.getFullYear() === currentYear) {
        retiredThisYear++;
      }
    });

    return {
      total: retiredRecords.length,
      retiredThisYear,
    };
  }, [retiredRecords]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder(field === "umur" ? "desc" : "asc");
    }
  };

  const filteredAndSorted = useMemo(() => {
    const list = retiredRecords.filter((r) => {
      const matchSearch =
        r.nip.toLowerCase().includes(search.toLowerCase()) ||
        r.nama.toLowerCase().includes(search.toLowerCase()) ||
        (r.unit_kerja && r.unit_kerja.toLowerCase().includes(search.toLowerCase()));

      return matchSearch;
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

        if (sortField === "pensiun_date") {
          const dateA =
            getPensionDate(getBirthDateFromNip(a.nip, a.tanggal_lahir))?.getTime() ?? 0;
          const dateB =
            getPensionDate(getBirthDateFromNip(b.nip, b.tanggal_lahir))?.getTime() ?? 0;
          return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
        }

        return 0;
      });
    }

    return list;
  }, [retiredRecords, search, sortField, sortOrder]);

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <span className="ms-1 text-gray-400 opacity-60 text-xs">↕</span>;
    }
    return (
      <span className="ms-1 text-red-600 dark:text-red-400 font-bold text-xs">
        {sortOrder === "asc" ? "▲" : "▼"}
      </span>
    );
  };

  const handleOpenDetail = (pppk: PppkRecord) => {
    setSelectedPppk(pppk);
    setIsDetailOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 dark:border-red-900/40 dark:bg-red-950/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-red-800 dark:text-red-300">
                Total Pegawai Pensiun (≥ 58 Th)
              </p>
              <h3 className="text-2xl font-bold text-red-900 dark:text-red-100 mt-1">
                {stats.total} <span className="text-sm font-normal text-gray-500">Personel</span>
              </h3>
            </div>
            <div className="flex size-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-300">
              <ArchiveIcon className="size-6" />
            </div>
          </div>
          <p className="text-[11px] text-red-700/80 dark:text-red-300/80 mt-3">
            Telah purna tugas &amp; dipisahkan dari alur penerbitan SPK
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Mencapai Pensiun Tahun Ini
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats.retiredThisYear}{" "}
                <span className="text-sm font-normal text-gray-500">Personel</span>
              </h3>
            </div>
            <div className="flex size-12 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              <span className="text-xl">📅</span>
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-3">
            Genap 58 tahun di tahun kalender {new Date().getFullYear()}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 dark:border-blue-900/40 dark:bg-blue-950/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-blue-800 dark:text-blue-300">
                Daftar Pegawai Aktif
              </p>
              <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                {initialRecords.length - retiredRecords.length}{" "}
                <span className="text-sm font-normal text-gray-500">Personel</span>
              </h3>
            </div>
            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300">
              <UsersIcon className="size-6" />
            </div>
          </div>
          <div className="mt-3">
            <Link
              href="/admin/pppk"
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-100 underline"
            >
              Lihat Data PPPK &amp; Kontrak Aktif ➔
            </Link>
          </div>
        </div>
      </div>

      {/* Banner Informasi Regulasi */}
      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-red-950 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200 text-xs flex items-start gap-3">
        <span className="text-xl shrink-0">ℹ️</span>
        <div>
          <h4 className="font-bold text-sm">
            Arsip Khusus Pegawai Purna Tugas (Batas Usia Pensiun 58 Tahun)
          </h4>
          <p className="mt-0.5 text-red-800/90 dark:text-red-300/90 leading-relaxed">
            Pegawai pada daftar ini dipisahkan secara otomatis dari daftar PPPK aktif. Hal ini memastikan Admin tidak dapat secara tidak sengaja mencentang atau menerbitkan SPK baru bagi personel yang telah mencapai batas usia pensiun.
          </p>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-xs">
            <Input
              placeholder="Cari NIP, Nama, atau Unit Kerja..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ps-9"
            />
            <SearchIcon className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
          </div>

          <div className="flex items-center gap-2">
            <Link href="/admin/pppk">
              <Button size="sm" variant="outline">
                <UsersIcon className="size-4 me-1.5" />
                Kembali ke Pegawai Aktif
              </Button>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 dark:bg-white/2">
                <TableCell className="w-12 text-center font-semibold">No</TableCell>
                <TableCell
                  onClick={() => handleSort("nip")}
                  className="cursor-pointer font-semibold select-none hover:text-red-600 transition"
                >
                  NIP {renderSortIndicator("nip")}
                </TableCell>
                <TableCell
                  onClick={() => handleSort("nama")}
                  className="cursor-pointer font-semibold select-none hover:text-red-600 transition"
                >
                  Nama Pegawai {renderSortIndicator("nama")}
                </TableCell>
                <TableCell
                  onClick={() => handleSort("umur")}
                  className="cursor-pointer font-semibold select-none hover:text-red-600 transition"
                >
                  Umur (NIP) {renderSortIndicator("umur")}
                </TableCell>
                <TableCell
                  onClick={() => handleSort("pensiun_date")}
                  className="cursor-pointer font-semibold select-none hover:text-red-600 transition"
                >
                  Tanggal Capai BUP {renderSortIndicator("pensiun_date")}
                </TableCell>
                <TableCell className="font-semibold">Kontrak Terakhir</TableCell>
                <TableCell className="font-semibold">Unit Kerja</TableCell>
                <TableCell className="font-semibold text-center">Aksi</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <span className="text-3xl">👥</span>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                        {search
                          ? "Tidak ada data pegawai pensiun yang cocok dengan pencarian."
                          : "Belum ada pegawai yang mencapai Batas Usia Pensiun (58 Tahun)."}
                      </p>
                      <p className="text-xs text-gray-400 max-w-md">
                        {search
                          ? "Periksa kembali kata kunci pencarian Anda."
                          : "Seluruh personel PPPK saat ini masih berada dalam batas usia dinas produktif (< 58 Tahun)."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSorted.map((row, index) => {
                  const birthDate = getBirthDateFromNip(row.nip, row.tanggal_lahir);
                  const age = calculateAge(birthDate);
                  const pDate = getPensionDate(birthDate, BATAS_USIA_PENSIUN);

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
                        <div>
                          <span className="inline-flex rounded-full bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 text-xs font-bold">
                            {age} Tahun (BUP)
                          </span>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            Lahir: {formatBirthDateShort(birthDate)}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="text-xs font-medium text-red-700 dark:text-red-400">
                          {pDate
                            ? formatIndonesianDate(pDate.toISOString().split("T")[0])
                            : "-"}
                        </span>
                        <p className="text-[10px] text-gray-400">Genap 58 Tahun</p>
                      </TableCell>

                      <TableCell>
                        <span className="text-xs text-gray-600 dark:text-gray-300">
                          s.d. {row.kontrak_selesai || "-"}
                        </span>
                        {row.spk?.batch?.nomor_surat && (
                          <p className="text-[10px] font-mono text-gray-400 truncate max-w-[120px]">
                            {row.spk.batch.nomor_surat}
                          </p>
                        )}
                      </TableCell>

                      <TableCell>
                        <span className="text-xs text-gray-600 dark:text-gray-300">
                          {row.unit_kerja || "-"}
                        </span>
                      </TableCell>

                      <TableCell className="text-center">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-xs text-brand-600 hover:text-brand-800 hover:bg-brand-50 dark:text-brand-400"
                          onClick={() => handleOpenDetail(row)}
                        >
                          <EyeIcon className="size-3.5 me-1" />
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Modal Detail Pensiun */}
      <PensiunDetailModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        pppk={selectedPppk}
      />
    </div>
  );
}
