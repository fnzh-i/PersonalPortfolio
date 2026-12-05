import { useState } from "react";
export default function ActivityArtwork({
  src,
  label,
  avatar = false,
}: {
  src?: string;
  label: string;
  avatar?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  return (
    <span
      className={`presence-artwork${avatar ? " presence-avatar" : ""}`}
      aria-hidden="true"
    >
      {src && failed !== src ? (
        <img
          src={src}
          alt=""
          width="48"
          height="48"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(src)}
        />
      ) : (
        <span>{avatar ? "FN" : label.charAt(0).toUpperCase() || "↗"}</span>
      )}
    </span>
  );
}
