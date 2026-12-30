import { IconWhatsApp } from "./Icons";
import { TRIAL_DAYS, trialUrl, whatsappDemoHref } from "@/app/lib/site";

/** نوار پایین موبایل؛ جای دکمه‌ی شناور واتساپ که روی متن می‌افتاد. دکمه‌ی چت در همین ردیف می‌نشیند. */
export default function MobileBar({ chat }: { chat: boolean }) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 flex h-16 items-center gap-2 border-t border-cream-300 bg-white px-3 sm:hidden ${chat ? "pl-[4.25rem]" : ""}`}
    >
      <a href={trialUrl} className="gradient-primary flex h-11 flex-1 items-center justify-center rounded-xl text-sm font-bold text-white">
        {TRIAL_DAYS.toLocaleString("fa-IR")} روز رایگان
      </a>
      <a
        href={whatsappDemoHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-cream-300 text-sm font-bold text-ink-900"
      >
        <IconWhatsApp className="h-5 w-5 text-[#25D366]" />
        واتساپ
      </a>
    </div>
  );
}
