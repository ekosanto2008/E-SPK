import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { identifier, password } = await request.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "NIP / Email dan Password wajib diisi" },
        { status: 400 }
      );
    }

    const trimmedId = String(identifier).trim();
    const isEmail = trimmedId.includes("@");
    const supabaseAdmin = createAdminClient();

    let emailToAuth = trimmedId;

    if (!isEmail) {
      // Input adalah NIP PPPK
      // 1. Cek apakah NIP terdaftar di data master pppk
      const { data: pppkData, error: pppkErr } = await supabaseAdmin
        .from("pppk")
        .select("id, user_id, nip, nama, profil_lengkap")
        .eq("nip", trimmedId)
        .single();

      if (pppkErr || !pppkData) {
        return NextResponse.json(
          { error: "NIP tidak terdaftar dalam pangkalan data PPPK TNI AL. Silakan periksa kembali atau hubungi Administrator Disminpersal." },
          { status: 404 }
        );
      }

      emailToAuth = `${trimmedId}@spk.internal`;

      // 2. Lazy Registration & Sinkronisasi Kredensial Awal:
      // Cek user_id di tabel pppk atau profiles terlebih dahulu (aman untuk ribuan user tanpa limit 50 listUsers)
      let authUserId: string | undefined = pppkData.user_id || undefined;

      if (!authUserId) {
        const { data: existingProfile } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("email", emailToAuth)
          .maybeSingle();

        authUserId = existingProfile?.id;
      }

      if (!authUserId) {
        // Buat akun auth baru dengan password default = NIP
        const { data: newAuth, error: createAuthErr } =
          await supabaseAdmin.auth.admin.createUser({
            email: emailToAuth,
            password: password,
            email_confirm: true,
            user_metadata: {
              role: "pppk",
              nip: trimmedId,
              name: pppkData.nama,
            },
          });

        if (createAuthErr) {
          // Fallback: jika akun auth ternyata sudah ada namun belum punya row di profiles
          let page = 1;
          while (!authUserId) {
            const { data: pageData } = await supabaseAdmin.auth.admin.listUsers({
              page,
              perPage: 1000,
            });
            const users = pageData?.users || [];
            const found = users.find((u) => u.email === emailToAuth);
            if (found) {
              authUserId = found.id;
              break;
            }
            if (users.length < 1000) break;
            page++;
          }

          if (!authUserId) {
            return NextResponse.json(
              { error: createAuthErr.message || "Gagal membuat akun PPPK" },
              { status: 500 }
            );
          }
        } else if (newAuth.user) {
          authUserId = newAuth.user.id;
        }
      }

      if (authUserId && password === trimmedId) {
        // Jika user login menggunakan password awal (NIP), pastikan kata sandi auth selalu sinkron
        await supabaseAdmin.auth.admin.updateUserById(authUserId, {
          password: password,
          email_confirm: true,
        });
      }

      // Pastikan record profile ada
      await supabaseAdmin.from("profiles").upsert({
        id: authUserId,
        role: "pppk",
        email: emailToAuth,
      });

      // Tautkan user_id ke tabel pppk jika belum tertaut
      if (pppkData.user_id !== authUserId) {
        await supabaseAdmin
          .from("pppk")
          .update({ user_id: authUserId })
          .eq("id", pppkData.id);
      }
    }

    return NextResponse.json({
      success: true,
      email: emailToAuth,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}

