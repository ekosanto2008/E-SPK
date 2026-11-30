"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import AdminPppkNonaktifPage from "../pppk-nonaktif/page";

export default function AdminPensiunLegacyRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/pppk-nonaktif");
  }, [router]);

  return <AdminPppkNonaktifPage />;
}
