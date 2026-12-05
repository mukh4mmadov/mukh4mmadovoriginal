import StatisticsView from "@/components/progress/StatisticsView";
import readingTestsModule from "@/data/readingTests_new";
import { toReadingCatalog } from "@/lib/reading/catalog.mjs";

const readingTests = toReadingCatalog(readingTestsModule?.readingTests);

export default function Page() {
  return <StatisticsView readingTests={readingTests} />;
}
