import listeningTests, { getListeningTest } from "@/data/listeningTests";
import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "IELTS Listening practice test";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return listeningTests.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }) {
  const { slug } = await params;
  const test = getListeningTest(slug);
  return ogCard({
    eyebrow: "IELTS Listening",
    title: test?.title || "Listening practice test",
    subtitle: "Four sections · 40 questions · built-in audio controls",
  });
}
