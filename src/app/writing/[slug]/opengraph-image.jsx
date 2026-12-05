import writingTasks, { getWritingTask } from "@/data/writingTasks";
import { ogCard, ogContentType, ogSize } from "@/lib/og/og-card";

export const alt = "IELTS Academic Writing practice task";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return writingTasks.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }) {
  const { slug } = await params;
  const task = getWritingTask(slug);
  return ogCard({
    eyebrow: task ? `IELTS Writing Task ${task.task}` : "IELTS Academic Writing",
    title: task?.title || "Writing practice task",
    subtitle: task?.type || null,
    chips: ["Free", "Timer and word count", "AI feedback"],
  });
}
