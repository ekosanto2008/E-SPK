import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

const STATUS_STORAGE_PATH = "meta/pppk_status.json";

export async function POST(request: Request) {
  try {
    const { pppk_id, status_pegawai, catatan_status, tanggal_status } =
      await request.json();

    if (!pppk_id || !status_pegawai) {
      return NextResponse.json(
        { error: "ID Pegawai dan status_pegawai wajib diisi" },
        { status: 400 }
      );
    }

    const validStatuses = ["aktif", "pensiun", "resign", "meninggal"];
    if (!validStatuses.includes(status_pegawai)) {
      return NextResponse.json(
        { error: `Status tidak valid. Pilihan: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();

    // 1. Coba update kolom tabel pppk jika kolom sudah ada
    try {
      await supabaseAdmin
        .from("pppk")
        .update({
          status_pegawai,
          catatan_status: catatan_status || null,
          tanggal_status: tanggal_status || null,
        } as any)
        .eq("id", pppk_id);
    } catch {
      // Abaikan jika kolom fisik belum ada di skema SQL
    }

    // 2. Simpan juga ke storage meta/pppk_status.json sebagai penyimpanan persisten aman
    let statusMap: Record<string, any> = {};
    try {
      const { data: fileData } = await supabaseAdmin.storage
        .from("signatures")
        .download(STATUS_STORAGE_PATH);

      if (fileData) {
        const text = await fileData.text();
        statusMap = JSON.parse(text || "{}");
      }
    } catch {
      statusMap = {};
    }

    statusMap[pppk_id] = {
      status_pegawai,
      catatan_status: catatan_status || null,
      tanggal_status: tanggal_status || new Date().toISOString().split("T")[0],
      updated_at: new Date().toISOString(),
    };

    await supabaseAdmin.storage
      .from("signatures")
      .upload(
        STATUS_STORAGE_PATH,
        Buffer.from(JSON.stringify(statusMap, null, 2)),
        {
          upsert: true,
          contentType: "application/json",
        }
      );

    return NextResponse.json({
      success: true,
      pppk_id,
      status_pegawai,
      message: `Status pegawai berhasil diperbarui menjadi ${status_pegawai.toUpperCase()}`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal memperbarui status pegawai" },
      { status: 500 }
    );
  }
}
