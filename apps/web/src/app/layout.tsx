import type { Metadata } from "next";
import { getCurrentPublicUser } from "@/lib/session";
import { PublicShell } from "@/components/PublicShell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PromptCanvas — AI Design Inspiration & Prompt Platform",
    template: "%s | PromptCanvas",
  },
  description:
    "Great design starts with inspiration. Discover exceptional website designs, experience interactive previews, and copy detailed AI prompts to build with AI.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentPublicUser();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=document.querySelector('meta[name="color-scheme"]');var s=localStorage.getItem('color-scheme');if(m&&(s==='light'||s==='dark')){m.content=s;}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <PublicShell user={user}>{children}</PublicShell>
      </body>
    </html>
  );
}
