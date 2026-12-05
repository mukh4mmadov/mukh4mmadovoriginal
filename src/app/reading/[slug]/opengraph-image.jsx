import readingTestsModule from "@/data/readingTests_new";
import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "IELTS Academic Reading practice passage";
export const size = ogSize;
export const contentType = ogContentType;

const readingTests = readingTestsModule?.readingTests || [];

export function generateStaticParams() {
  return readingTests.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }) {
  const { slug } = await params;
  const test = readingTests.find((item) => item.slug === slug);
  const questionCount = (test?.passages?.[0]?.questionGroups || []).reduce((sum, group) => sum + (group.questions?.length || 0), 0);
  return ogCard({
    eyebrow: "IELTS Academic Reading",
    title: test?.title || "Reading practice passage",
    subtitle: test ? `${questionCount} questions · 20 minutes · built-in highlighter` : null,
  });
}
