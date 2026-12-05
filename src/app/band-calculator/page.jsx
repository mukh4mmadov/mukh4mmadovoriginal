import BandCalculator from "@/components/progress/BandCalculator";

export const metadata = {
  title: "IELTS Academic Band Calculator",
  description: "Convert Reading and Listening correct answers into a band, add Writing and Speaking, and estimate your overall IELTS Academic band.",
  alternates: { canonical: "/band-calculator" },
};

export default function Page() {
  return <BandCalculator />;
}
