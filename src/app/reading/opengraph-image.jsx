import readingTestsModule from "@/data/readingTests_new";
import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "IELTS Academic Reading practice passages";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  const count = readingTestsModule?.readingTests?.length || 0;
  return ogCard({
    eyebrow: "IELTS Academic Reading",
    title: "Reading practice passages",
    subtitle: `${count} timed passages with question-by-question feedback.`,
  });
}
