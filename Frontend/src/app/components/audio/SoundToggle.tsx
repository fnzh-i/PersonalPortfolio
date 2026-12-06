import { useInterfaceSound } from "../../context/sound";

export default function SoundToggle() {
  const { enabled, toggle } = useInterfaceSound();
  return <button type="button" className="sound-control" data-sound="off"
    aria-label={enabled ? "Mute interface sounds" : "Enable interface sounds"}
    aria-pressed={enabled} title={enabled ? "Sounds on" : "Sounds muted"} onClick={toggle}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4z" />
      {enabled ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></> : <path d="m16 9 6 6m0-6-6 6" />}
    </svg>
  </button>;
}
