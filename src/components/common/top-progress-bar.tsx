"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Modern Gradient Progress Bar di bagian paling atas layar saat transisi halaman / loading.
 * Menggunakan gradasi modern: Brand Blue -> Purple -> Pink -> Sky Blue dengan efek glow halus.
 */
export default function TopProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const start = () => {
    setVisible(true);
    setProgress(15);

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 90;
        }
        // Perlahan bergerak maju
        const step = Math.max(1, (90 - prev) * 0.1);
        return prev + step;
      });
    }, 120);
  };

  const complete = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setProgress(100);

    // Fade out setelah mencapai 100%
    setTimeout(() => {
      setVisible(false);
      setTimeout(() => setProgress(0), 300);
    }, 250);
  };

  // Saat rute berubah, selesaikan animasi
  useEffect(() => {
    complete();
  }, [pathname, searchParams]);

  // Intersep klik pada internal link <a> untuk memulai progress bar secara instan
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      const targetAttr = target.getAttribute("target");

      // Cek apakah tautan internal, bukan target _blank, dan bukan hash anchor
      if (
        href &&
        !href.startsWith("http://") &&
        !href.startsWith("https://") &&
        !href.startsWith("mailto:") &&
        !href.startsWith("tel:") &&
        !href.startsWith("#") &&
        targetAttr !== "_blank" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey
      ) {
        // Jangan trigger jika navigasi ke rute yang sama persis
        if (href !== window.location.pathname) {
          start();
        }
      }
    };

    const handleCustomStart = () => start();
    const handleCustomStop = () => complete();

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("app-loading-start", handleCustomStart);
    window.addEventListener("app-loading-stop", handleCustomStop);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("app-loading-start", handleCustomStart);
      window.removeEventListener("app-loading-stop", handleCustomStop);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 inset-x-0 z-[999999] h-[3.5px] overflow-hidden"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 300ms ease-in-out",
      }}
    >
      <div
        className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 via-purple-500 to-pink-500 shadow-[0_0_12px_rgba(99,102,241,0.9),0_0_6px_rgba(236,72,153,0.8)]"
        style={{
          width: `${progress}%`,
          transition: progress === 100 ? "width 200ms ease-out" : "width 300ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      />
    </div>
  );
}
