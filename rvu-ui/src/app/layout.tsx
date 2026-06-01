import { Outfit } from 'next/font/google';
import './globals.css';

import { SidebarProvider } from '@/context/SidebarContext';
import { ThemeProvider } from '@/context/ThemeContext';
import type { Metadata } from "next";

const outfit = Outfit({
  subsets: ["latin"],
});

const openemrBase = (process.env.NEXT_PUBLIC_OPENEMR_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");
const openemrLogo = `${openemrBase}/sites/default/images/logos/core/login/primary/logo.svg`;

export const metadata: Metadata = {
  title: "RVU Dashboard",
  description: "RVU Dashboard with OpenEMR handoff login",
  icons: {
    icon: [{ url: openemrLogo, type: "image/svg+xml" }],
    shortcut: [{ url: openemrLogo, type: "image/svg+xml" }],
    apple: [{ url: openemrLogo, type: "image/svg+xml" }],
  },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark")document.documentElement.classList.add("dark");else{localStorage.setItem("theme","light");document.documentElement.classList.remove("dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${outfit.className} bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100`}>
        <ThemeProvider>
          <SidebarProvider>{children}</SidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
