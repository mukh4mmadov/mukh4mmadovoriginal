import ReadingList from "@/components/reading/ReadingList";
import readingTestsModule from "@/data/readingTests_new";
import { toReadingCatalog } from "@/lib/reading/catalog.mjs";

const readingTests = toReadingCatalog(readingTestsModule?.readingTests);

export default function Page() {
  return <ReadingList readingTests={readingTests} />;
}
