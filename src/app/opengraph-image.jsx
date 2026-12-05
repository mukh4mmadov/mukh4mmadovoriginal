import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "Mukh4mmadov IELTS: free IELTS Academic practice";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogCard({
    eyebrow: "IELTS Academic",
    title: "Free IELTS Academic practice",
    subtitle: "Reading, Listening and Writing in an exam-style screen, with progress tracking.",
  });
}
