import AchievementsView from "@/components/gamification/AchievementsView";

export const metadata = {
  title: "Achievements",
  description: "Your XP, level, badges and study streak.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/achievements" },
};

export default function Page() {
  return <AchievementsView />;
}
