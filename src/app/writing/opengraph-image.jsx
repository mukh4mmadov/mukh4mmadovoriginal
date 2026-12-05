import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "IELTS Academic Writing practice";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogCard({
    eyebrow: "IELTS Academic Writing",
    title: "Writing Task 1 and Task 2 practice",
    subtitle: "Timer, word count and AI feedback on the four official criteria.",
    chips: ["Free", "Timer and word count", "AI feedback"],
  });
}
