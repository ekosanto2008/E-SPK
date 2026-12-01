"use client";

import GradientLoader from "@/components/common/gradient-loader";
import PageBreadcrumb from "@/components/common/page-breadcrumb";
import AdminSpkManagement from "@/components/admin/spk/admin-spk-management";
import type { AdminSpkValidationItem } from "@/components/admin/spk/types";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { supabase } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";

export default function AdminSpkPage() {
  const [items, setItems] = useState<AdminSpkValidationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSpks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAllRows((from, to) =>
        supabase
          .from("spk")
          .select(`
            id,
            status,
            scan_ttd_url,
            ttd_pppk_at,
            ttd_laksma_at,
            alasan_tolak,
            pppk:pppk_id (
              id,
              nip,
              nama,
              jabatan,
              unit_kerja
            ),
            batch:batch_id (
              id,
              nomor_surat,
              masa_kerja_mulai,
              masa_kerja_selesai
            )
          `)
          .in("status", ["menunggu_ttd_laksma", "selesai", "ditolak"])
          .order("ttd_pppk_at", { ascending: false })
          .order("id", { ascending: true })
          .range(from, to)
      );

      const formatted: AdminSpkValidationItem[] = (data || []).map((row: any) => ({
        id: row.id,
        status: row.status,
        scan_ttd_url: row.scan_ttd_url,
        ttd_pppk_at: row.ttd_pppk_at,
        ttd_laksma_at: row.ttd_laksma_at,
        alasan_tolak: row.alasan_tolak,
        pppk: row.pppk,
        batch: row.batch,
      }));

      setItems(formatted);
    } catch (err) {
      console.error("Gagal mengambil daftar SPK Admin:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSpks();
  }, [fetchSpks]);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Verifikasi & Pengesahan SPK PPPK" />

      {loading ? (
        <GradientLoader text="Memuat berkas SPK masuk..." className="py-24" />
      ) : (
        <AdminSpkManagement initialItems={items} onRefresh={fetchSpks} />
      )}
    </div>
  );
}

