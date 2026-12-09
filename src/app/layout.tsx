import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'OralLynk',
  description: 'One OralLynk ID for dentalOS and every OralLynk app.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${montserrat.className} h-full antialiased`}>
      <body className="bg-bg text-text min-h-full">{children}</body>
    </html>
  );
}
