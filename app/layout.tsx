import type {Metadata} from 'next';
import './globals.css'; // Global styles
import QueryProvider from '@/providers/query-provider';

export const metadata: Metadata = {
  title: 'AllerLens',
  description: 'Pindai menu makanan untuk mendeteksi alergen menggunakan AI.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `
            try {
              let isDark = true; // default to true
              const stored = localStorage.getItem('darkMode');
              if (stored === 'false') {
                isDark = false;
              }
              if (isDark) {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.remove('dark');
              }
            } catch (_) {}
          `
        }} />
      </head>
      <body className="min-h-screen" suppressHydrationWarning>
        <QueryProvider>
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}
