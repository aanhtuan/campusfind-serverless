import type { Metadata } from "next";
import localFont from "next/font/local";
import { themeStartupScript } from "@/lib/theme";
import "./globals.css";

const campusFont = localFont({
  src: [
    { path: "./fonts/be-vietnam-pro-regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/be-vietnam-pro-semibold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/be-vietnam-pro-extrabold.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-campus",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CampusFind | Tìm lại đồ, kết nối cộng đồng",
  description: "Tìm và đăng tin đồ thất lạc trong trường. Gửi bằng chứng sở hữu riêng tư, hẹn bàn giao và xác nhận nhận đồ.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" data-theme="dark" className={campusFont.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeStartupScript }} /></head>
      <body>
        <a href="#main-content" className="skip-link">Chuyển đến nội dung chính</a>
        {children}
      </body>
    </html>
  );
}
