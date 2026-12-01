"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import TablePagination from "@/components/common/table-pagination";
import { FileIcon, SearchIcon, UploadIcon } from "@/icons";
import { Link } from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";
import BatchGenerateDialog from "./batch-generate-dialog";
import EditStatusModal from "./edit-status-modal";
import ImportDialog from "./import-dialog";
import PppkTableRows from "./pppk-table-rows";
import SummaryCards from "./summary-cards";
import type { PppkRecord } from "./types";
import {
  calculateAge,
  getBirthDateFromNip,
  getKontrakStatus,
  isPegawaiNonAktif,
  BATAS_USIA_PENSIUN,
} from "./utils";

interface PppkManagementProps {
  initialRecords: PppkRecord[];
  onRefresh: () => void;
}

type SortField = "nip" | "nama" | "umur" | "kontrak_selesai" | null;
type SortOrder = "asc" | "desc";

export default function PppkManagement({
  initialRecords,
  onRefresh,
}: PppkManagementProps) {
  // Pisahkan pegawai aktif dan pegawai tidak aktif (pensiun, resign, atau meninggal)
  const { activeRecords, nonAktifRecords } = useMemo(() => {
    const active: PppkRecord[] = [];
    const nonAktif: PppkRecord[] = [];

    initialRecords.forEach((r) => {
      if (isPegawaiNonAktif(r)) {
        nonAktif.push(r);
      } else {
        active.push(r);
      }
    });

    return { activeRecords: active, nonAktifRecords: nonAktif };
  }, [initialRecords]);

  // Halaman ini HANYA menampilkan pegawai aktif / belum pensiun agar pegawai non-aktif tidak ikut tercentang
  const [records, setRecords] = useState<PppkRecord[]>(activeRecords);
  const [search, setSearch] = useState("");
  const [filterOption, setFilterOption] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [editingPppk, setEditingPppk] = useState<PppkRecord | null>(null);
  const [isEditStatusOpen, setIsEditStatusOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Sorting state (default: umur desc jika ingin mendahulukan yang tertua/mendekati pensiun)
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Sinkronkan records jika initialRecords berubah dari fetch parent
  useMemo(() => {
    setRecords(activeRecords);
  }, [activeRecords]);

  // Handle klik header kolom untuk sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else {
        // Toggle kembali ke default atau null
        setSortField(null);
        setSortOrder("asc");
      }
    } else {
      setSortField(field);
      // Khusus umur defaultnya 'desc' agar yang paling tua/dekat pensiun tampil teratas
      setSortOrder(field === "umur" ? "desc" : "asc");
    }
  };

  // Filter & Sort list
  const filteredAndSorted = useMemo(() => {
    const list = records.filter((r) => {
      const matchSearch =
        r.nip.toLowerCase().includes(search.toLowerCase()) ||
        r.nama.toLowerCase().includes(search.toLowerCase());

      if (!matchSearch) return false;

      const birthDate = getBirthDateFromNip(r.nip, r.tanggal_lahir);
      const age = calculateAge(birthDate);

      if (filterOption === "habis") {
        return getKontrakStatus(r.kontrak_selesai).status === "habis";
      }
      if (filterOption === "segera") {
        return getKontrakStatus(r.kontrak_selesai).status === "segera";
      }
      if (filterOption === "aktif") {
        return getKontrakStatus(r.kontrak_selesai).status === "aktif";
      }
      if (filterOption === "mendekati_pensiun") {
        // Usia 57 tahun (1 tahun menuju 58)
        return age !== null && age === BATAS_USIA_PENSIUN - 1;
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

        if (sortField === "kontrak_selesai") {
          return sortOrder === "asc"
            ? a.kontrak_selesai.localeCompare(b.kontrak_selesai)
            : b.kontrak_selesai.localeCompare(a.kontrak_selesai);
        }

        return 0;
      });
    }

    // Tempatkan peserta yang dicentang di baris paling atas; jika di-uncheck otomatis kembali ke posisi awal
    if (selectedIds.length > 0) {
      const selectedOrder = new Map(selectedIds.map((id, idx) => [id, idx]));
      const selectedRows: PppkRecord[] = [];
      const unselectedRows: PppkRecord[] = [];

      for (const item of list) {
        if (selectedOrder.has(item.id)) {
          selectedRows.push(item);
        } else {
          unselectedRows.push(item);
        }
      }

      selectedRows.sort(
        (a, b) => (selectedOrder.get(a.id) ?? 0) - (selectedOrder.get(b.id) ?? 0)
      );

      return [...selectedRows, ...unselectedRows];
    }

    return list;
  }, [records, search, filterOption, sortField, sortOrder, selectedIds]);

  // Reset ke halaman 1 ketika filter/pencarian/urutan/jumlah baris berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterOption, sortField, sortOrder, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRecords = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safeCurrentPage, pageSize]);

  // Statistik cards
  const stats = useMemo(() => {
    let habis = 0,
      segera = 0,
      aktif = 0,
      nearingPension = 0;
    records.forEach((r) => {
      const st = getKontrakStatus(r.kontrak_selesai).status;
      if (st === "habis") habis++;
      else if (st === "segera") segera++;
      else aktif++;

      const birthDate = getBirthDateFromNip(r.nip, r.tanggal_lahir);
      const age = calculateAge(birthDate);
      if (age !== null && age === BATAS_USIA_PENSIUN - 1) {
        nearingPension++;
      }
    });
    return { total: records.length, habis, segera, aktif, nearingPension };
  }, [records]);

  const handleSelectAll = (checked: boolean) => {
    const pageIds = paginatedRecords.map((r) => r.id);
    if (checked) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const selectedPppkObjects = records.filter((r) => selectedIds.includes(r.id));
  const selectedActiveCount = selectedPppkObjects.filter(
    (r) => getKontrakStatus(r.kontrak_selesai).status === "aktif"
  ).length;

  const handleExcludeActive = () => {
    const nonActiveIds = records
      .filter(
        (r) =>
          selectedIds.includes(r.id) &&
          getKontrakStatus(r.kontrak_selesai).status !== "aktif"
      )
      .map((r) => r.id);
    setSelectedIds(nonActiveIds);
  };

  const handleExcludePppks = (idsToExclude: string[]) => {
    setSelectedIds((prev) => prev.filter((id) => !idsToExclude.includes(id)));
  };

  // Render sort icon helper
  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <span className="ms-1 text-gray-400 opacity-60 text-xs">↕</span>;
    }
    return (
      <span className="ms-1 text-brand-600 dark:text-brand-400 font-bold text-xs">
        {sortOrder === "asc" ? "▲ (Naik)" : "▼ (Turun)"}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <SummaryCards
        total={stats.total}
        habis={stats.habis}
        segera={stats.segera}
        aktif={stats.aktif}
      />

      {/* Banner informasi jika ada pegawai yang tidak aktif (pensiun, resign, meninggal) dan dialihkan ke menu PPPK Tidak Aktif */}
      {nonAktifRecords.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">ℹ️</span>
            <div>
              <p className="text-sm font-semibold">
                PPPK Tidak Aktif Terpisah ({nonAktifRecords.length} Personel)
              </p>
              <p className="text-xs text-blue-800/80 dark:text-blue-300/80">
                Terdapat <strong>{nonAktifRecords.length} personel</strong> dengan status Pensiun, Resign, atau Meninggal. Untuk mencegah kesalahan pemilihan SPK, pegawai tidak aktif otomatis dipisahkan dari daftar aktif.
              </p>
            </div>
          </div>

          <Link href="/admin/pppk-nonaktif">
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 text-xs h-8 bg-white dark:bg-gray-800 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-300 hover:bg-blue-50"
            >
              Buka Menu PPPK Tidak Aktif ➔
            </Button>
          </Link>
        </div>
      )}

      {/* Banner informasi jika ada personel mendekati batas usia pensiun */}
      {stats.nearingPension > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-900 dark:border-amber-900/40 dark:bg-amber-500/10 dark:text-amber-300">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">⚠️</span>
            <div>
              <p className="text-sm font-semibold">
                Perhatian Batas Usia Pensiun (BUP {BATAS_USIA_PENSIUN} Tahun)
              </p>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                Terdapat <strong>{stats.nearingPension} personel PPPK</strong> yang telah mendekati usia pensiun (57 tahun). Pastikan masa perpanjangan kontrak disesuaikan sebelum membuat SPK baru.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setFilterOption("mendekati_pensiun");
              setSortField("umur");
              setSortOrder("desc");
            }}
            className="shrink-0 text-xs h-8 bg-white dark:bg-gray-800 border-amber-300 dark:border-amber-700"
          >
            Lihat Personel (57 Th)
          </Button>
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative w-full max-w-xs">
              <Input
                placeholder="Cari NIP atau Nama..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
              />
              <SearchIcon className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
            </div>

            <select
              value={filterOption}
              onChange={(e) => setFilterOption(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <option value="all">Semua Pegawai Aktif</option>
              <optgroup label="Status Kontrak">
                <option value="habis">🔴 Kontrak Habis</option>
                <option value="segera">🟡 Habis &lt; 1 Bulan</option>
                <option value="aktif">🟢 Masih Aktif</option>
              </optgroup>
              <optgroup label="Status Batas Usia Pensiun">
                <option value="mendekati_pensiun">🟡 Mendekati Pensiun (57 Th)</option>
              </optgroup>
            </select>

            {sortField && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-gray-500 hover:text-gray-800"
                onClick={() => setSortField(null)}
              >
                Reset Urutan
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {selectedActiveCount > 0 && (
              <div className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
                <span>⚠️</span>
                <span>
                  <strong>{selectedActiveCount}</strong> Kontrak Aktif Tercentang
                </span>
                <button
                  type="button"
                  onClick={handleExcludeActive}
                  className="underline hover:text-amber-950 dark:hover:text-amber-100 font-semibold cursor-pointer ms-0.5"
                  title="Hapus centang untuk personel yang masa kontrak kerjanya masih aktif"
                >
                  (Kecualikan)
                </button>
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsImportOpen(true)}
            >
              <UploadIcon className="size-4 me-1.5" />
              Import CSV/Excel
            </Button>

            <Button
              size="sm"
              disabled={selectedIds.length === 0}
              onClick={() => setIsBatchOpen(true)}
            >
              <FileIcon className="size-4 me-1.5" />
              Buat SPK ({selectedIds.length})
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 dark:bg-white/2">
                <TableCell className="w-10">
                  <Checkbox
                    checked={
                      paginatedRecords.length > 0 &&
                      paginatedRecords.every((r) => selectedIds.includes(r.id))
                    }
                    onCheckedChange={(checked) =>
                      handleSelectAll(Boolean(checked))
                    }
                  />
                </TableCell>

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
                  Nama PPPK {renderSortIndicator("nama")}
                </TableCell>

                {/* Kolom Umur dengan Fitur Sortir */}
                <TableCell
                  onClick={() => handleSort("umur")}
                  className="cursor-pointer font-semibold select-none hover:text-brand-600 transition"
                  title="Klik untuk mengurutkan berdasarkan Umur"
                >
                  <span className="flex items-center">
                    Umur {renderSortIndicator("umur")}
                  </span>
                </TableCell>

                <TableCell
                  onClick={() => handleSort("kontrak_selesai")}
                  className="cursor-pointer font-semibold select-none hover:text-brand-600 transition"
                >
                  Habis Kontrak {renderSortIndicator("kontrak_selesai")}
                </TableCell>

                <TableCell className="font-semibold">Status SPK</TableCell>
                <TableCell className="font-semibold">Profil</TableCell>
                <TableCell className="font-semibold text-center">Status</TableCell>
              </TableRow>
            </TableHeader>
            <PppkTableRows
              records={paginatedRecords}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onEditStatus={(p) => {
                setEditingPppk(p);
                setIsEditStatusOpen(true);
              }}
            />
          </Table>
        </div>

        <TablePagination
          currentPage={safeCurrentPage}
          totalItems={filteredAndSorted.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <ImportDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onSuccess={onRefresh}
      />

      <BatchGenerateDialog
        open={isBatchOpen}
        onOpenChange={setIsBatchOpen}
        selectedPppks={selectedPppkObjects}
        onExcludePppk={handleToggleSelect}
        onExcludePppks={handleExcludePppks}
        onSuccess={() => {
          setSelectedIds([]);
          onRefresh();
        }}
      />

      <EditStatusModal
        open={isEditStatusOpen}
        onOpenChange={setIsEditStatusOpen}
        pppk={editingPppk}
        onSuccess={onRefresh}
      />
    </div>
  );
}
