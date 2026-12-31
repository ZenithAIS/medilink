// راهنماهای بلاگ مرتبط با هر محصول و خدمت، تا صفحات فروش به مقاله‌ها لینک بدهند و مقاله‌های تازه از صفحات ایندکس‌شده کشف شوند.
// فقط اسلاگ مقاله‌های منتشرشده را اینجا بگذارید.
export type Guide = { slug: string; title: string };

const G = {
  "clinic-management-software": "نرم‌افزار مدیریت مطب: راهنمای کامل انتخاب و راه‌اندازی",
  "electronic-patient-record": "پرونده الکترونیک سلامت بیمار؛ چه چیزی باید ثبت شود",
  "clinic-financial-management": "مدیریت مالی مطب؛ صندوق، کارتخوان و درصد همکاری پزشکان",
  "paperless-clinic": "کلینیک بدون کاغذ؛ نقشهٔ راه دیجیتالی‌کردن مطب در ۹۰ روز",
  "cloud-vs-onprem-clinic-software": "نرم افزار مطب ابری یا نصبی؛ کدام امن‌تر است",
  "online-appointment-booking": "راه‌اندازی نوبت‌دهی اینترنتی مطب",
  "smart-waitlist": "لیست انتظار هوشمند؛ پر کردن خودکار نوبت‌های کنسل‌شده",
  "prepaid-appointment-booking": "نوبت‌دهی با پیش‌پرداخت؛ کاهش کنسلی",
  "reduce-no-show-rate": "چطور نرخ عدم‌حضور بیماران را کم کنیم",
  "medical-chatbot": "چت بات پزشکی؛ چه کارهایی را در مطب انجام دهد و چه کارهایی را نه",
  "voice-assistant-clinic": "دستیار صوتی فارسی برای منشی مطب",
  "smart-triage": "تریاژ هوشمند قبل از ویزیت",
  "appointment-reminder-sms": "پیامک یادآوری نوبت مطب؛ متن‌های آماده و زمان‌بندی ارسال",
  "patient-follow-up": "پیگیری بیمار بعد از ویزیت",
  "waiting-room-text": "متن انتظار در مطب؛ نمونه پیام برای تابلو و پیامک",
  "clinic-kpi-reports": "گزارش‌گیری مطب؛ ۱۰ شاخص کلیدی ماهانه",
  "multi-branch-clinic-dashboard": "داشبورد مدیریت کلینیک چندشعبه",
  "clinic-seo": "سئو مطب؛ چطور بیماران محله شما را در گوگل پیدا کنند",
  "clinic-patient-acquisition": "جذب بیمار برای کلینیک: از گوگل و اینستاگرام تا بیمار وفادار",
  "beauty-clinic-software": "نرم افزار کلینیک زیبایی؛ راهنمای انتخاب",
  "dental-practice-software": "نرم‌افزار دندانپزشکی؛ امکانات لازم و تست پیش از خرید",
  "online-patient-intake": "فرم پذیرش آنلاین بیمار",
} as const;

type Slug = keyof typeof G;
const pick = (...slugs: Slug[]): Guide[] => slugs.map((slug) => ({ slug, title: G[slug] }));

export const relatedGuides: Record<string, Guide[]> = {
  // محصولات
  "clinic-management": pick("clinic-management-software", "electronic-patient-record", "clinic-financial-management", "paperless-clinic", "cloud-vs-onprem-clinic-software"),
  "appointment-automation": pick("online-appointment-booking", "smart-waitlist", "prepaid-appointment-booking", "reduce-no-show-rate"),
  "beauty-clinic-software": pick("beauty-clinic-software", "online-patient-intake", "clinic-financial-management", "patient-follow-up"),
  "dental-clinic-software": pick("dental-practice-software", "electronic-patient-record", "clinic-financial-management", "online-appointment-booking"),
  "ai-assistant": pick("medical-chatbot", "voice-assistant-clinic", "smart-triage"),
  "sms-automation": pick("appointment-reminder-sms", "patient-follow-up", "waiting-room-text", "reduce-no-show-rate"),
  "medical-bi": pick("clinic-kpi-reports", "multi-branch-clinic-dashboard", "clinic-financial-management"),
  // خدمات
  "medical-seo": pick("clinic-seo", "clinic-patient-acquisition"),
  "ai-website-design": pick("clinic-patient-acquisition", "online-patient-intake", "online-appointment-booking"),
};
