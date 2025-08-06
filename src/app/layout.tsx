import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import ThemeToggleWrapper from "@/components/theme-toggle-wrapper";
import { Toaster } from "sonner"; // ✅ add toaster

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ADmyBRAND Insights",
  description: "AI-powered analytics dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {/* Top-right theme toggle */}
          <div className="p-4 flex justify-end">
            <ThemeToggleWrapper />
          </div>

          {/* App content */}
          {children}

          {/* ✅ Global toast notifications */}
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
