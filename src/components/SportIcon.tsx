export type SportIconName = 'home' | 'map' | 'plus' | 'ball' | 'user' | 'pin' | 'back' | 'chat' | 'check';
const paths: Record<SportIconName, React.ReactNode> = {
  home: <path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  map: <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15" />,
  plus: <path d="M12 5v14M5 12h14" />,
  ball: <><circle cx="12" cy="12" r="9" /><path d="m9 9 3-2 3 2-1 4h-4zm-5 1 5-1m6 0 5 1m-6 3 3 5m-7-5-3 5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 4-7 8-7s7 2 8 7" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z" /><circle cx="12" cy="10" r="2" /></>,
  back: <path d="m15 18-6-6 6-6" />,
  chat: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />,
  check: <path d="m5 12 4 4L19 6" />,
};
export default function SportIcon({ name }: { name: SportIconName }) {
  return <svg className="sport-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
