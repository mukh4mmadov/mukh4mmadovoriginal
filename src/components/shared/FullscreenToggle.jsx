"use client";

import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;

export function fullscreenSupported() {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  return Boolean((document.fullscreenEnabled || document.webkitFullscreenEnabled) && (root.requestFullscreen || root.webkitRequestFullscreen));
}

export async function exitFullscreen() {
  if (typeof document === "undefined" || !fullscreenElement()) return;
  try {
    if (document.exitFullscreen) await document.exitFullscreen();
    else document.webkitExitFullscreen?.();
  } catch {
  }
}

export default function FullscreenToggle({ className = "", showLabel = false }) {
  const [supported, setSupported] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSupported(fullscreenSupported());
    const sync = () => setIsFullscreen(Boolean(fullscreenElement()));
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    sync();
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  async function toggleFullscreen() {
    setError("");
    const root = document.documentElement;
    try {
      if (fullscreenElement()) await exitFullscreen();
      else if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: "hide" });
      else root.webkitRequestFullscreen?.();
    } catch {
      setError("Fullscreen is unavailable in this browser.");
    }
  }

  if (!supported) return null;
  const label = isFullscreen ? "Exit full screen" : "Full screen";

  return (
    <>
      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        aria-label={label}
        aria-pressed={isFullscreen}
        title={label}
        className={className}
      >
        {isFullscreen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
        {showLabel && <span className="exam-btn-label">{label}</span>}
      </button>
      {error && <span role="status" className="sr-only">{error}</span>}
    </>
  );
}
