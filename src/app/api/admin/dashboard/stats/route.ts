import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabaseAdmin = createAdminClient();

    const [
      { count: totalPppk },
      { count: pendingPppk },
      { count: pendingLaksma },
      { count: finished },
    ] = await Promise.all([
      supabaseAdmin.from("pppk").select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("spk")
        .select("*", { count: "exact", head: true })
        .eq("status", "menunggu_ttd_pppk"),
      supabaseAdmin
        .from("spk")
        .select("*", { count: "exact", head: true })
        .eq("status", "menunggu_ttd_laksma"),
      supabaseAdmin
        .from("spk")
        .select("*", { count: "exact", head: true })
        .eq("status", "selesai"),
    ]);

    return NextResponse.json({
      success: true,
      stats: {
        totalPppk: totalPppk || 0,
        pendingPppk: pendingPppk || 0,
        pendingLaksma: pendingLaksma || 0,
        pendingValidation: pendingLaksma || 0,
        finished: finished || 0,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat statistik" },
      { status: 500 }
    );
  }
}

