import { BATAS_USIA_PENSIUN, calculateAge, getBirthDateFromNip } from "@/components/admin/pppk/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const {
      nomor_surat,
      masa_kerja_mulai,
      masa_kerja_selesai,
      tanggal_surat,
      kepmenhan_nomor,
      kepmenhan_tanggal,
      pppk_ids,
    } = await request.json();

    if (
      !nomor_surat ||
      !masa_kerja_mulai ||
      !masa_kerja_selesai ||
      !pppk_ids?.length
    ) {
      return NextResponse.json(
        { error: "Data batch SPK dan daftar PPPK tidak lengkap" },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();

    // 1. Ambil data seluruh PPPK terpilih dan validasi Batas Usia Pensiun (BUP 58 Tahun)
    // Gunakan chunk 200 id agar aman untuk pemilihan massal > 1000 personel
    const CHUNK_SIZE = 200;
    const selectedPppkList: any[] = [];
    for (let i = 0; i < pppk_ids.length; i += CHUNK_SIZE) {
      const idChunk = pppk_ids.slice(i, i + CHUNK_SIZE);
      const { data: chunkData, error: pppkErr } = await supabaseAdmin
        .from("pppk")
        .select("id, nama, nip, tanggal_lahir")
        .in("id", idChunk);

      if (pppkErr) {
        return NextResponse.json(
          { error: pppkErr.message || "Gagal mengambil data PPPK terpilih" },
          { status: 500 }
        );
      }
      if (chunkData) selectedPppkList.push(...chunkData);
    }

    if (!selectedPppkList.length) {
      return NextResponse.json(
        { error: "Data personel PPPK terpilih tidak ditemukan" },
        { status: 400 }
      );
    }

    const endContractDate = new Date(masa_kerja_selesai);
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

    const rejectedPersonnel: Array<{
      nama: string;
      nip: string;
      currentAge: number | null;
      projectedAge: number | null;
      reason: string;
    }> = [];

    for (const p of selectedPppkList) {
      const pRecord = p as Record<string, any>;
      const currentStatus =
        pRecord.status_pegawai || statusMap[p.id]?.status_pegawai || "aktif";

      if (currentStatus !== "aktif") {
        rejectedPersonnel.push({
          nama: p.nama,
          nip: p.nip,
          currentAge: null,
          projectedAge: null,
          reason: `Pegawai berstatus TIDAK AKTIF (${currentStatus.toUpperCase()})`,
        });
        continue;
      }

      const birthDate = getBirthDateFromNip(p.nip, p.tanggal_lahir);
      const currentAge = calculateAge(birthDate);
      const projectedAge =
        birthDate && !isNaN(endContractDate.getTime())
          ? calculateAge(birthDate, endContractDate)
          : null;

      if (currentAge !== null && currentAge >= BATAS_USIA_PENSIUN) {
        rejectedPersonnel.push({
          nama: p.nama,
          nip: p.nip,
          currentAge,
          projectedAge,
          reason: `Sudah mencapai/melebihi batas usia pensiun (${currentAge} tahun >= ${BATAS_USIA_PENSIUN} tahun)`,
        });
      } else if (projectedAge !== null && projectedAge >= BATAS_USIA_PENSIUN) {
        rejectedPersonnel.push({
          nama: p.nama,
          nip: p.nip,
          currentAge,
          projectedAge,
          reason: `Masa perpanjangan kontrak berakhir saat/setelah mencapai usia pensiun (akan berusia ${projectedAge} tahun pada ${masa_kerja_selesai}, batas pensiun: ${BATAS_USIA_PENSIUN} tahun)`,
        });
      }
    }

    if (rejectedPersonnel.length > 0) {
      const detailInfo = rejectedPersonnel
        .map(
          (r) =>
            `${r.nama} (NIP: ${r.nip}, Umur saat ini: ${r.currentAge} th ➔ Proyeksi di akhir kontrak: ${r.projectedAge} th)`
        )
        .join("; ");
      return NextResponse.json(
        {
          error: `Sistem Menolak: Perpanjangan SPK tidak dapat diterbitkan karena ${rejectedPersonnel.length} personel akan melampaui Batas Usia Pensiun (${BATAS_USIA_PENSIUN} tahun): ${detailInfo}. Silakan sesuaikan tanggal akhir kontrak atau kecualikan personel tersebut.`,
        },
        { status: 400 }
      );
    }

    // 2. Ambil setting SPK aktif
    const { data: setting, error: setErr } = await supabaseAdmin
      .from("spk_settings")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (setErr || !setting) {
      return NextResponse.json(
        {
          error:
            "Pengaturan SPK aktif belum ditemukan. Atur di menu Pengaturan SPK terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    // 2. Buat record settings khusus jika nomor atau tanggal Kepmenhan di-set spesifik untuk batch ini
    let targetSettingsId = setting.id;
    if (
      (kepmenhan_nomor && kepmenhan_nomor.trim() !== setting.kepmenhan_nomor) ||
      (kepmenhan_tanggal && kepmenhan_tanggal.trim() !== setting.kepmenhan_tanggal)
    ) {
      const { data: customSetting, error: customErr } = await supabaseAdmin
        .from("spk_settings")
        .insert({
          nama_laksma: setting.nama_laksma,
          pangkat_laksma: setting.pangkat_laksma,
          jabatan_laksma: setting.jabatan_laksma,
          ttd_laksma_url: setting.ttd_laksma_url,
          kepmenhan_nomor: kepmenhan_nomor ? kepmenhan_nomor.trim() : setting.kepmenhan_nomor,
          kepmenhan_tanggal: kepmenhan_tanggal ? kepmenhan_tanggal.trim() : setting.kepmenhan_tanggal,
          is_active: false,
        })
        .select("id")
        .single();

      if (!customErr && customSetting) {
        targetSettingsId = customSetting.id;
      }
    }

    // 3. Buat record batch baru terhubung ke setting yang sesuai
    const { data: batch, error: batchErr } = await supabaseAdmin
      .from("spk_batch")
      .insert({
        settings_id: targetSettingsId,
        nomor_surat,
        masa_kerja_mulai,
        masa_kerja_selesai,
        tanggal_surat,
        jumlah_pppk: pppk_ids.length,
      })
      .select()
      .single();

    if (batchErr || !batch) {
      return NextResponse.json(
        { error: batchErr?.message || "Gagal membuat batch" },
        { status: 500 }
      );
    }

    // 3. Update SPK lama milik PPPK terpilih menjadi 'expired' (bertahap per chunk)
    for (let i = 0; i < pppk_ids.length; i += CHUNK_SIZE) {
      const idChunk = pppk_ids.slice(i, i + CHUNK_SIZE);
      await supabaseAdmin
        .from("spk")
        .update({ status: "expired" })
        .in("pppk_id", idChunk)
        .neq("status", "expired");
    }

    // 4. Insert SPK baru untuk masing-masing PPPK (bertahap per 500 baris)
    const INSERT_CHUNK = 500;
    for (let i = 0; i < pppk_ids.length; i += INSERT_CHUNK) {
      const idChunk = pppk_ids.slice(i, i + INSERT_CHUNK);
      const newSpkRecords = idChunk.map((id: string) => ({
        pppk_id: id,
        batch_id: batch.id,
        status: "menunggu_ttd_pppk",
      }));

      const { error: spkErr } = await supabaseAdmin
        .from("spk")
        .insert(newSpkRecords);

      if (spkErr) {
        return NextResponse.json({ error: spkErr.message }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true, batchId: batch.id });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal memproses batch SPK" },
      { status: 500 }
    );
  }
}

