import Image from "next/image";
import type { RaidType } from "@/lib/types";

const COINS: Partial<Record<RaidType, string>> = {
  TA: "/images/raid-ta.webp",
  GA: "/images/raid-ga.webp",
  JFD: "/images/raid-jfd.webp",
};

function FinalRestrictionIcon() {
  return (
    <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden="true">
      <defs>
        <linearGradient id="frr-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2a54a" />
          <stop offset="1" stopColor="#b8681a" />
        </linearGradient>
      </defs>
      <path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75Z" fill="url(#frr-fill)" stroke="#ffd59a" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="9" y="5.6" width="6" height="2.6" rx="0.8" fill="#fff8ec" />
      <rect x="7.6" y="9.6" width="8.8" height="2.6" rx="0.8" fill="#fff8ec" />
      <rect x="6.2" y="13.6" width="11.6" height="2.6" rx="0.8" fill="#fff8ec" />
    </svg>
  );
}

export function RaidIcon({ type }: { type: RaidType }) {
  if (type === "FRR") return <FinalRestrictionIcon />;
  const src = COINS[type];
  return src ? <Image src={src} alt="" width={24} height={24} unoptimized /> : null;
}
