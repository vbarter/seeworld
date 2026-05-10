import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";
import { BackgroundMusic } from "@/components/background-music";

const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
});

const oswald = Oswald({
    variable: "--font-oswald",
    subsets: ["latin"],
    weight: ["500", "600"],
});

export const metadata: Metadata = {
    title: "seeworld — Timed Cards",
    description:
        "Travel destinations showcase with timed-card opening animation.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={`${inter.variable} ${oswald.variable} tcs-body`}>
                {children}
                <BackgroundMusic />
            </body>
        </html>
    );
}
