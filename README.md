# نمایشگاه سه‌بعدی مجتمع علوم پزشکی شیراز

پروژه تعاملی و سه‌بعدی نمایشگاه دانش‌آموزی مجتمع علوم پزشکی شیراز، آماده انتشار مستقیم روی **GitHub Pages**.

## ۱. مسیر آپلود ۶ مدل مجری سه‌بعدی (VRM)
کافی است فایل‌های `.vrm` (نسخه VRM 0.x یا VRM 1.0) را مستقیماً در پوشه `public/models/` با نام‌های زیر آپلود کنید. به محض آپلود، مدل واقعی به‌صورت خودکار جایگزین مدل پیش‌نمایش می‌شود:

- `public/models/medical-bio.vrm` — تالار پزشکی و زیست
- `public/models/ai.vrm` — تالار هوش مصنوعی
- `public/models/coding.vrm` — تالار کدنویسی
- `public/models/engineering.vrm` — تالار فنی و مهندسی
- `public/models/research.vrm` — تالار علمی و پژوهشی
- `public/models/art-design.vrm` — تالار هنر و طراحی

## ۲. ویرایش اطلاعات پروژه‌های نمایشگاه
اطلاعات پروژه‌ها، نام دانش‌آموزان و توضیحات هر ۶ تالار در فایل زیر قرار دارد و مجری‌های هوش مصنوعی از همین فایل برای پاسخ‌گویی استفاده می‌کنند:

- `public/data/projects.json`

## ۳. تنظیم کلید Gemini و انتشار خودکار روی GitHub Pages
1. در مخزن گیت‌هاب خود به مسیر **Settings → Pages** بروید و در بخش **Build and deployment → Source** گزینه **GitHub Actions** را انتخاب کنید.
2. برای فعال‌سازی پاسخ‌گویی پیشرفته با Gemini، به مسیر **Settings → Secrets and variables → Actions** بروید و کلیدهای زیر را اضافه کنید (تا پیش از تنظیم کلید، پاسخ‌گویی هوشمند محلی روی `projects.json` بدون وقفه کار می‌کند):
   - `VITE_GEMINI_API_KEY` (کلید API)
   - `VITE_GEMINI_BASE_URL` (اختیاری — پیش‌فرض: `https://generativelanguage.googleapis.com/v1beta`)
   - `VITE_GEMINI_MODEL` (اختیاری — پیش‌فرض: `gemini-helium`)
3. هر بار که فایل `.vrm` جدیدی در `public/models/` آپلود کنید یا `public/data/projects.json` را ویرایش کنید، ورک‌فلو `.github/workflows/deploy.yml` به‌صورت خودکار سایت را بیلد و روی GitHub Pages منتشر می‌کند.
