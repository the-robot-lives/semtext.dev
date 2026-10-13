import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import "./globals.css";

const siteUrl = "https://semtext.dev";
const title = "SemText — docs people read, data models trust";
const description =
  "SemText: one XHTML file that reads like Markdown and extracts like structured data. Marked-up facts, steps and caveats give models exact records; the same file opens in a browser as interactive pages. Part of The Robot Lives portfolio.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "semtext",
  authors: [{ name: "The Robot Lives", url: "https://therobotlives.com" }],
  keywords: [
    "semtext",
    "XHTML",
    "Markdown replacement",
    "AI prompts",
    "structured documents",
    "web components",
    "Lit",
    "The Robot Lives",
  ],
  robots: { index: true, follow: true },
  alternates: { canonical: siteUrl },
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: "semtext",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 675,
        alt: "SemText — docs people read, data models trust.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="docs-bg min-h-screen antialiased">
        {/* SemText vocabulary + the one shipped theme, global: the hero,
            the home sections, /elements and /docs all render with them.
            React 19 hoists precedence-marked stylesheets into <head>. */}
        <link
          rel="stylesheet"
          precedence="semtext"
          href="/semtext/semtext.css"
        />
        <link
          rel="stylesheet"
          precedence="semtext"
          href="/semtext/themes/minimal-tech-light.css"
        />
        <a className="skip-link" href="#main">
          Skip to docs
        </a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
