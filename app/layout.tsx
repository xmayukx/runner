import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/providers/theme-provider";
import { bric, clashDisplay, lausanne } from "@/lib/fonts";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Toaster2 } from "@/components/ui/sonner";
import { BillingProvider } from "@/providers/billing-provider";

export const metadata: Metadata = {
  title: "Runner - Automation Tool",
  description: "A automation tool for your daily tasks",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
    >
      {/* the theme script sets the class on <html> before React loads; this covers that tag only */}
      <html lang="en" suppressHydrationWarning>
        <body className={`${lausanne.className}`}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            forcedTheme="dark"
            disableTransitionOnChange
          >
            <BillingProvider>
              <Toaster />
              <Toaster2 />
              {children}
            </BillingProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
