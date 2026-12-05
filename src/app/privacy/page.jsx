import LegalPage from "@/components/shared/LegalPage";

export const metadata = {
  title: "Privacy Policy",
  description: "How Mukh4mmadov IELTS collects and processes personal data.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    title: "Service Operator and Contact",
    body: [
      "Mukh4mmadov IELTS is operated by Muhammadov Ozodbek. You can contact us through the Help form on the website, by email at omuhammadov467@gmail.com, or on Telegram at @mukh4mmadov.",
      "The project is operated from Uzbekistan. No postal address is provided on this page; please use the electronic contact methods listed above for written inquiries.",
    ],
  },
  {
    title: "Information We Collect",
    body: [
      "When you create an account, we may process account information such as your email address and the name in your profile.",
      "Reading exercises may save your selected answers, results, time spent, progress, and text highlights. Support requests and replies may be stored in your support history, including the subject, message, steps to reproduce an issue, page URL, and our responses.",
      "The website is free and no longer accepts donations or payments. Donation screenshots and donation review messages submitted earlier remain stored in Supabase, visible to the submitting account and site administrators, and the screenshots stay scheduled for automatic deletion 3 months after their review was marked confirmed or not confirmed.",
      "If you are signed in, XP activity is saved to your account: the type of activity and the test it relates to, when it started and finished, the points earned, and badges unlocked. This is used to show your level, streak and badges and to keep XP fair. If the leaderboard is open and you choose to join it, other signed-in learners can see your first name, the first letter of your surname and your XP. You can leave the leaderboard at any time on the Achievements page.",
      "When you submit a writing task for AI feedback, your essay, word count, time spent, estimated band, and the feedback are saved to your account.",
      "AI conversations are stored in your browser's local storage. If you are signed in, conversations that received a response are also saved to your account in Supabase. Before your first AI request in each browser, the site asks you to acknowledge what is sent and how it is stored; you can reset that choice in Settings.",
      "The website may store your display preferences, temporary reading drafts, and choices such as analytics consent in your browser's local storage.",
    ],
  },
  {
    title: "How We Use Information",
    body: [
      "We use this information to manage your account, show reading results and statistics, respond to support requests, maintain security, and identify problems with the website.",
      "Usage analytics are optional. You can turn them on or off in Settings. Analytics events are not sent unless you have enabled analytics. Analytics events do not include question text or your answers.",
    ],
  },
  {
    title: "AI Coach and Writing Feedback",
    body: [
      "AI features are available only to signed-in accounts and have daily limits. To apply these limits, the number of AI requests you make each day is stored with your account.",
      "When you request writing feedback, the task prompt and your essay are sent to the AI provider to generate an estimated band and comments.",
      "When you use the AI chat, your message, previous messages in the conversation, relevant passage and question context, and answer context from an active test may be sent to Google Gemini to generate a response. Successful conversations are saved in your browser and, if you are signed in, to your account. This policy will be updated if the service changes.",
      "AI responses may be inaccurate or incomplete. Do not enter personal or confidential information in the chat.",
    ],
  },
  {
    title: "Service Providers and Data Location",
    body: [
      "The website uses Supabase to store account and reading data and Vercel to host the website. The Supabase project region is listed as Tokyo, Japan (ap-northeast-1). AI requests are currently sent to Gemini. As a result, some information may be processed outside Uzbekistan.",
      "Uzbekistan has requirements concerning the storage and processing of data in other countries. The region listed here describes a service configuration and is not a conclusion about legal compliance; applicable requirements for such transfers should be reviewed separately. Personal data is kept confidential as required by applicable law.",
    ],
  },
  {
    title: "Retention and Deletion Requests",
    body: [
      "Account and reading history are kept while your account is active. Analytics events are scheduled for deletion after 12 months. Resolved support requests are scheduled for deletion 12 months after closure; older support chats are scheduled for deletion after 12 months without activity. Donation screenshots are scheduled for deletion 3 months after the review is marked confirmed or not confirmed. Donation chat messages have no automatic deletion schedule and can be removed by request. These automatic schedules run once a day after they are enabled on the service.",
      "Account-stored AI conversations are scheduled for deletion after 12 months without activity. Copies in your browser may remain in local storage until you delete them or they are overwritten; the chat restores only conversations from the last 24 hours.",
      "You can request a copy, correction, or deletion of your information through the Help form, by email, or on Telegram. Requests are handled manually. For an account request, sign in and use the Help form, or contact us from the email address on the account so we can verify it. Requests are reviewed in light of applicable requirements. Signing out does not by itself delete your information.",
    ],
  },
  {
    title: "Users Under 18",
    body: [
      "If you are under 18, obtain permission from your parent or legal guardian before creating an account. If you do not have permission, do not create an account or submit personal information.",
    ],
  },
  {
    title: "Changes to This Policy",
    body: [
      "This page may be updated when the service or applicable requirements change. The current version will be published at this URL.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updatedAt="October 4, 2026"
      intro="This page explains how Mukh4mmadov IELTS processes information when you use accounts, reading exercises, support, and AI features."
      sections={sections}
    />
  );
}
