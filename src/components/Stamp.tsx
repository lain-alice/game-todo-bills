/** 다 했으면 도장, 하는 중이면 진행된 만큼 채운 동그라미 */
export function Stamp({ rate, star = false, tilt = -9 }: { rate: number; star?: boolean; tilt?: number }) {
  if (rate >= 1) {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true" style={{ rotate: `${tilt}deg` }}>
        <path fill="currentColor" d="M24 2l4 3 5-1 3 4 5 1 1 5 4 4-2 5 2 5-4 4-1 5-5 1-3 4-5-1-4 3-4-3-5 1-3-4-5-1-1-5-4-4 2-5-2-5 4-4 1-5 5-1 3-4 5 1z" />
        <circle cx="24" cy="23" r="16.5" fill="none" stroke="#fff" strokeWidth="1.5" />
        {star && <path fill="#fff" d="M24 11l3.8 8.1 8.9 1.1-6.6 6.1 1.7 8.8L24 30.7l-7.8 4.4 1.7-8.8-6.6-6.1 8.9-1.1z" />}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill={star ? "var(--bg)" : "none"} stroke={star ? "var(--mut)" : "var(--line)"} strokeWidth="3" />
      {rate > 0 && (
        <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" strokeWidth="3"
          pathLength="100" strokeDasharray={`${rate * 100} 100`} transform="rotate(-90 24 24)" />
      )}
    </svg>
  );
}
