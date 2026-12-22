import { PIN_ART } from './pinPaths';

export function PinArt({ id, won }: { id: string; won: boolean }) {
  const a = PIN_ART[id];
  return (
    <svg className="pin-art" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill={won ? a.color : '#efe7ea'} stroke={won ? '#e2b27c' : '#d8c8cf'} strokeWidth="5" />
      <path d={a.d} fill="none" stroke={won ? a.ink : '#c3aeb8'} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      {won && <path d="M20 36A34 34 0 0 1 40 17" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" />}
    </svg>
  );
}
