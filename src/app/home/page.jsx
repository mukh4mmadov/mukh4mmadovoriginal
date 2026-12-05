import HomeDashboard from "@/components/home/HomeDashboard";
import readingTestsModule from "@/data/readingTests_new";
import { toReadingCatalog } from "@/lib/reading/catalog.mjs";

const readingTests = toReadingCatalog(readingTestsModule?.readingTests);

export default function Page() {
  return <HomeDashboard readingTests={readingTests} />;
}
