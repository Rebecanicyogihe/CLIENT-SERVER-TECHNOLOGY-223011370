"use client";

export default function BrandLogo({
  showWordmark = false,
  tone = "dark",
  className = "",
}: {
  showWordmark?: boolean;
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <span className={`brand-logo ${tone} ${className}`.trim()} aria-label="Staff Attendance logo">
      <svg className="brand-logo-mark" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="saLogoGrad" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8A8CF6" />
            <stop offset="1" stopColor="#5759CA" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saLogoGrad)" />
        <circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1" />
        <path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M31 14.5L33.4 12.1" stroke="rgba(255,255,255,0.8)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF" />
        <path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {showWordmark && <span className="brand-wordmark">Staff Attendance</span>}
    </span>
  );
}
