"use client";

import { useId } from "react";

export default function BrandLogo({
  showWordmark = false,
  tone = "dark",
  className = "",
  subtitle = "Attendance & timesheets",
}: {
  showWordmark?: boolean;
  tone?: "dark" | "light";
  className?: string;
  subtitle?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `saLogoGrad-${uid}`;
  const glowId = `saLogoGlow-${uid}`;

  return (
    <span className={`brand-logo ${tone} ${className}`.trim()} aria-label="StaffPulse logo">
      <svg className="brand-logo-mark" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8E90F8" />
            <stop offset="1" stopColor="#5558CA" />
          </linearGradient>
          <linearGradient id={glowId} x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="rgba(255,255,255,0.28)" />
            <stop offset="1" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="40" height="40" rx="14" fill={`url(#${gradId})`} />
        <rect x="5.5" y="5.5" width="37" height="37" rx="12.5" stroke="rgba(255,255,255,0.22)" />
        <path d="M10 17h28" stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" />
        <path d="M16 10.5v5M32 10.5v5" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="23" cy="27" r="8.5" stroke="white" strokeWidth="2" />
        <circle cx="23" cy="27" r="8.5" fill={`url(#${glowId})`} />
        <path d="M23 22.4V27l3.4 2.2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="35.5" cy="34.5" r="5.8" fill="#F5F6FF" />
        <circle cx="35.5" cy="34.5" r="5.8" stroke="rgba(87,89,202,0.12)" />
        <path d="M33 34.6l1.8 1.8 3.4-3.9" stroke="#5B5DCF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {showWordmark && (
        <span className="brand-wordmark-wrap">
          <span className="brand-wordmark">StaffPulse</span>
          {subtitle ? <span className="brand-subtitle">{subtitle}</span> : null}
        </span>
      )}
    </span>
  );
}
