import { createAdminClient } from "@/lib/supabase/admin";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabaseAdmin = createAdminClient();

    const data = await fetchAllRows((from, to) =>
      supabaseAdmin
        .from("pppk")
        .select(`
          id,
          nip,
          nama,
          kontrak_mulai,
          kontrak_selesai,
          tempat_lahir,
          tanggal_lahir,
          pendidikan,
          alamat,
          jabatan,
          unit_kerja,
          profil_lengkap,
          spk (
            id,
            status,
            scan_ttd_url,
            spk_batch (
              nomor_surat
            )
          )
        `)
        .order("kontrak_selesai", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    );

    // Ambil metadata status tambahan dari storage
    let statusMap: Record<string, any> = {};
    try {
      const { data: fileData } = await supabaseAdmin.storage
        .from("signatures")
        .download("meta/pppk_status.json");
      if (fileData) {
        const text = await fileData.text();
        statusMap = JSON.parse(text || "{}");
      }
    } catch {
      statusMap = {};
    }

    const formatted = (data || []).map((row: any) => {
      const activeSpk = Array.isArray(row.spk)
        ? row.spk.find((s: any) => s.status !== "expired")
        : row.spk;

      const metaStatus = statusMap[row.id] || {};

      return {
        ...row,
        status_pegawai: row.status_pegawai || metaStatus.status_pegawai || "aktif",
        catatan_status: row.catatan_status || metaStatus.catatan_status || null,
        tanggal_status: row.tanggal_status || metaStatus.tanggal_status || null,
        spk: activeSpk
          ? {
              id: activeSpk.id,
              status: activeSpk.status,
              scan_ttd_url: activeSpk.scan_ttd_url,
              batch: activeSpk.spk_batch,
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal mengambil data PPPK" },
      { status: 500 }
    );
  }
}

