"use client";

import GradientLoader from "@/components/common/gradient-loader";
import PageBreadcrumb from "@/components/common/page-breadcrumb";
import NonaktifManagement from "@/components/admin/nonaktif/nonaktif-management";
import type { PppkRecord } from "@/components/admin/pppk/types";
import { useEffect, useState } from "react";

export default function AdminPppkNonaktifPage() {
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
      console.error("Gagal mengambil data pegawai:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  return (
    <div>
      <PageBreadcrumb pageTitle="Data PPPK Tidak Aktif (Pensiun / Resign / Meninggal)" />
      {loading ? (
        <GradientLoader text="Memuat data PPPK tidak aktif..." className="py-24" />
      ) : (
        <NonaktifManagement initialRecords={records} onRefresh={fetchRecords} />
      )}
    </div>
  );
}
