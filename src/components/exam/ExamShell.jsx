"use client";

import { useEffect } from "react";
import { exitFullscreen } from "@/components/shared/FullscreenToggle";

export default function ExamShell({ settings, children }) {
  useEffect(() => {
    document.body.classList.add("ielts-mock-active");
    return () => {
      document.body.classList.remove("ielts-mock-active");
      void exitFullscreen();
    };
  }, []);

  return (
    <div className="exam-root" data-exam-scheme={settings.scheme} data-exam-text={settings.textSize}>
      {children}
    </div>
  );
}
