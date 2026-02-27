import type { Metadata } from "next";
import { Zen_Kaku_Gothic_New } from "next/font/google";
import "./globals.css";

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-zen",
});

export const metadata: Metadata = {
  title: "案件獲得サポート",
  description:
    "スキル・経歴を入力するだけで、プロフィール文章生成から案件リサーチ、応募・面談準備までをサポート",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className={`${zenKaku.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
