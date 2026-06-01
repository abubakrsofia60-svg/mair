import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://www.mairstore.com";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: "Mair Store | Handcrafted Rings, Jewellery & Clothing",
  description:
    "Shop handcrafted rings, jewellery and clothing at Mair Store. Unique artisan rings, necklaces, apparel and wearable art.",
  alternates: { canonical: siteUrl },
  openGraph: {
    title: "Mair Store | Handcrafted Rings, Jewellery & Clothing",
    description:
      "Shop handcrafted rings, jewellery and clothing at Mair Store. Unique artisan rings, necklaces, apparel and wearable art.",
    url: siteUrl,
    siteName: "Mair Store",
    images: [
      {
        url: "https://raw.githubusercontent.com/abubakrsofia60-svg/mair/main/assets/logo.png",
      },
    ],
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
