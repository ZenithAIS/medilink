"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import ChatWidget from "./ChatWidget";

const CHAT_ON = process.env.NEXT_PUBLIC_AGENT_CHAT === "on";

// پنل ادمین یک اپ جداست، نه یک صفحه‌ی سایت؛ هدر/فوتر/دکمه‌ی واتساپ
// بازاریابی روی آن معنی ندارد.
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) return <>{children}</>;

  return (
    <>
      <Navbar />
      {children}
      <Footer />
      <WhatsAppButton />
      {CHAT_ON && <ChatWidget />}
    </>
  );
}
