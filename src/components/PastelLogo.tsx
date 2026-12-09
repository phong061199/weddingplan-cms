import React from "react";

export function PastelLogo({
  className = "h-8 w-auto",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={`inline-flex items-center select-none ${className}`}>
      <img
        src="/logo-wedding.png"
        alt="Wedding"
        className={compact ? "h-7 w-auto object-contain" : "h-8 sm:h-9 w-auto object-contain"}
      />
    </span>
  );
}
