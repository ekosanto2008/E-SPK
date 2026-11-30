"use client";

interface GradientLoaderProps {
  text?: string;
  className?: string;
}

/**
 * Modern In-Page Gradient Progress Bar untuk state loading tabel/konten.
 */
export default function GradientLoader({
  text = "Memuat data...",
  className = "py-16",
}: GradientLoaderProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center space-y-3.5 ${className}`}
    >
      <div className="relative h-2 w-64 max-w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-brand-500 via-purple-500 to-pink-500 shadow-[0_0_10px_rgba(99,102,241,0.5)] animate-progress-flow" />
      </div>
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 animate-pulse tracking-wide">
        {text}
      </p>
    </div>
  );
}
