"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useState } from "react";
import type { AdminSpkValidationItem } from "./types";

interface BatchSignConfirmDialogProps {
  items: AdminSpkValidationItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function BatchSignConfirmDialog({
  items,
  open,
  onOpenChange,
  onSuccess,
}: BatchSignConfirmDialogProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleBatchSign = async () => {
    setLoading(true);
    setErrorMsg(null);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("app-loading-start"));
    }

    try {
      const ids = items.map((i) => i.id);

      const res = await fetch("/api/admin/spk/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengesahkan berkas SPK.");
      }

      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal mengesahkan berkas SPK.");
    } finally {
      setLoading(false);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("app-loading-stop"));
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Konfirmasi Pengesahan & TTD SPK Massal</DialogTitle>
          <DialogDescription>
            Anda akan memvalidasi dan mengesahkan secara serentak sebanyak{" "}
            <strong>{items.length} berkas SPK PPPK</strong> yang telah diverifikasi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Modern Gradient Progress Bar */}
          {loading && (
            <div className="rounded-2xl border border-brand-200 bg-brand-50/80 p-4 dark:border-brand-900/40 dark:bg-brand-950/30 space-y-3 animate-in fade-in duration-300">
              <div className="flex items-center justify-between text-xs font-semibold text-brand-900 dark:text-brand-200">
                <span className="flex items-center gap-2">
                  <span className="relative flex size-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75"></span>
                    <span className="relative inline-flex size-2.5 rounded-full bg-brand-500"></span>
                  </span>
                  Sedang Mengesahkan &amp; Menandatangani SPK...
                </span>
                <span className="font-mono bg-brand-100 dark:bg-brand-900/50 px-2 py-0.5 rounded text-[11px]">
                  {items.length} Dokumen
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-brand-500 via-purple-500 to-pink-500 shadow-[0_0_12px_rgba(99,102,241,0.6)] animate-progress-flow" />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 text-center">
                Membubuhkan tanda tangan resmi Kadisminpersal dan memperbarui masa kontrak PPPK...
              </p>
            </div>
          )}

          {errorMsg && (
            <Alert variant="destructive" className="p-3 text-sm">
              {errorMsg}
            </Alert>
          )}

          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-blue-900 dark:border-blue-900/40 dark:bg-blue-500/10 dark:text-blue-300 space-y-1.5">
            <p className="font-semibold">Informasi Pengesahan:</p>
            <p>
              &bull; Tanda tangan resmi Kadisminpersal (yang telah dikonfigurasi di Pengaturan SPK) akan disahkan pada berkas terpilih.
            </p>
            <p>
              &bull; Status SPK akan menjadi <strong>Final (Selesai)</strong> dan masa kontrak aktif PPPK akan otomatis diperbarui.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button onClick={handleBatchSign} disabled={loading}>
            {loading ? "Sedang Mengesahkan..." : `Sahkan ${items.length} Dokumen`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

