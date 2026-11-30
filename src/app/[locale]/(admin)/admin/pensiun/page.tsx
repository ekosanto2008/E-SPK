"use client";

import PageBreadcrumb from "@/components/common/page-breadcrumb";
import PensiunManagement from "@/components/admin/pensiun/pensiun-management";
import type { PppkRecord } from "@/components/admin/pppk/types";
import { useEffect, useState } from "react";

export default function AdminPensiunPage() {
  const [records, setRecords] = useState<PppkRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pppk/list");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengambil data");
      setRecords(json.data || []);
    } catch (err) {
      console.error("Gagal mengambil data pegawai pensiun:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  return (
    <div>
      <PageBreadcrumb pageTitle="Data Pegawai Pensiun (BUP 58 Tahun)" />
      {loading ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500">
          Memuat data pegawai pensiun...
        </div>
      ) : (
        <PensiunManagement initialRecords={records} onRefresh={fetchRecords} />
      )}
    </div>
  );
}
