export const metadata = {
  title: 'Your Profile',
  description: 'Manage your IELTS profile, personal information, and account settings.',
  alternates: { canonical: '/profile' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Your Profile | Mukh4mmadov IELTS',
    description: 'Manage your IELTS profile, personal information, and account settings.',
    url: '/profile',
  },
};
export default function ProfileLayout({ children }) { return children; }
