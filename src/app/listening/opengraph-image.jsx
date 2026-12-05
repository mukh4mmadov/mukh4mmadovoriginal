import listeningTests from "@/data/listeningTests";
import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "IELTS Listening practice tests";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogCard({
    eyebrow: "IELTS Listening",
    title: "Listening practice tests",
    subtitle: `${listeningTests.length} four-section tests with 40 questions each and built-in audio controls.`,
  });
}
