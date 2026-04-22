import { useState } from 'react';
import {
  BookOpen, ShoppingCart, Users, Package, LayoutDashboard, 
  FolderTree, Truck, RotateCcw, Receipt, Landmark, 
  ChevronDown, ChevronUp, BarChart3, Settings, UserCog,
  HelpCircle, Shield
} from 'lucide-react';

interface GuideSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  color: string;
  description: string;
  steps: string[];
  tips?: string[];
}

const guideSections: GuideSection[] = [
  {
    id: 'dashboard',
    title: 'داشبورد',
    icon: <LayoutDashboard size={20} />,
    color: 'from-emerald-500 to-teal-500',
    description: 'داشبورد خلاصه‌ای از وضعیت کلی سیستم شامل فروش، هزینه‌ها، سود و بدهی‌ها را نمایش می‌دهد.',
    steps: [
      'کارت‌های بالای صفحه: خالص فروشات، مجموع هزینه‌ها، سود خالص و طلبات باقی را نشان می‌دهد.',
      'نمودار روند درآمد و هزینه: روند ماهانه درآمد و هزینه‌ها را به صورت گرافیکی نمایش می‌دهد.',
      'نمودار نوع پرداخت: نسبت فروش نقدی و نسیه را نشان می‌دهد.',
      'فیلتر زمانی: با دکمه‌های 7D، 30D و ALL می‌توانید بازه زمانی را تغییر دهید.',
      'بازه دلخواه: با کلیک روی «بازه دلخواه» تاریخ شروع و پایان را انتخاب کنید.',
    ],
    tips: ['برای مشاهده جزئیات هر کارت، روی آیکون لینک (↗) کلیک کنید.'],
  },
  {
    id: 'sales',
    title: 'فروش',
    icon: <ShoppingCart size={20} />,
    color: 'from-blue-500 to-indigo-500',
    description: 'ثبت فاکتور فروش به مشتریان با امکان فروش نقدی، نسیه و اقساطی.',
    steps: [
      'مشتری را از لیست انتخاب کنید یا نام/شماره مشتری را جستجو کنید.',
      'نوع پرداخت را انتخاب کنید: نقدی، نسیه یا اقساطی.',
      'جنس مورد نظر را از لیست محصولات انتخاب کنید.',
      'تعداد و تخفیف را وارد کنید و دکمه «افزودن» را بزنید.',
      'پس از افزودن همه اقلام، مبلغ پرداختی را وارد کرده و «ثبت فاکتور» را بزنید.',
      'برای چاپ فاکتور، روی آیکون چاپ در لیست فاکتورها کلیک کنید.',
    ],
    tips: [
      'از کلیدهای Tab و Enter برای حرکت سریع بین فیلدها استفاده کنید.',
      'در فروش نسیه، مبلغ باقیمانده به بدهی مشتری اضافه می‌شود.',
      'در فروش اقساطی، تعداد ماه‌های اقساط را مشخص کنید.',
    ],
  },
  {
    id: 'customers',
    title: 'مشتریان',
    icon: <Users size={20} />,
    color: 'from-violet-500 to-purple-500',
    description: 'مدیریت اطلاعات مشتریان شامل نام، شماره تماس، پاسپورت و وضعیت بدهی.',
    steps: [
      'برای افزودن مشتری جدید، دکمه «مشتری جدید» را بزنید.',
      'نام، شماره تماس و شماره پاسپورت را وارد کنید.',
      'در صورت نیاز، ضامن مشتری را انتخاب کنید.',
      'برای ویرایش اطلاعات، روی آیکون ویرایش کلیک کنید.',
      'بدهی مشتری به صورت خودکار از فاکتورهای نسیه محاسبه می‌شود.',
    ],
    tips: ['مشتریان بدهکار با رنگ قرمز مشخص می‌شوند.'],
  },
  {
    id: 'inventory',
    title: 'موجودی انبار',
    icon: <Package size={20} />,
    color: 'from-amber-500 to-orange-500',
    description: 'مدیریت محصولات، موجودی انبار و قیمت‌گذاری.',
    steps: [
      'برای افزودن محصول جدید، دکمه «محصول جدید» را بزنید.',
      'نام محصول، کد SKU، قیمت خرید و فروش را وارد کنید.',
      'دسته‌بندی و واحد اندازه‌گیری را انتخاب کنید.',
      'حداقل موجودی هشدار را تنظیم کنید تا سیستم به شما اطلاع دهد.',
      'موجودی محصولات با هر فروش و خرید به‌روز می‌شود.',
    ],
    tips: [
      'محصولاتی که موجودی‌شان کمتر از حد هشدار باشد با زنگ هشدار نمایش داده می‌شوند.',
      'از فیلتر دسته‌بندی و انبار برای جستجوی سریع‌تر استفاده کنید.',
    ],
  },
  {
    id: 'categories',
    title: 'دسته‌بندی‌ها',
    icon: <FolderTree size={20} />,
    color: 'from-teal-500 to-cyan-500',
    description: 'ایجاد و مدیریت دسته‌بندی محصولات با امکان تعریف فیلدهای سفارشی.',
    steps: [
      'دکمه «دسته‌بندی جدید» را بزنید و نام دسته‌بندی را وارد کنید.',
      'می‌توانید انبار پیش‌فرض برای هر دسته‌بندی تنظیم کنید.',
      'فیلدهای سفارشی مانند رنگ، سایز و غیره قابل تعریف هستند.',
      'با کلیک روی هر دسته‌بندی، لیست محصولات آن دسته نمایش داده می‌شود.',
    ],
  },
  {
    id: 'purchases',
    title: 'خریدها',
    icon: <Truck size={20} />,
    color: 'from-green-500 to-emerald-500',
    description: 'ثبت خرید محصولات از تأمین‌کنندگان و مدیریت فاکتورهای خرید.',
    steps: [
      'تأمین‌کننده را انتخاب کنید.',
      'محصولات خریداری شده را با تعداد و قیمت اضافه کنید.',
      'مبلغ پرداختی را وارد کنید.',
      'پس از ثبت، موجودی محصولات به‌روز می‌شود.',
    ],
    tips: ['مبلغ باقیمانده خرید به حساب تأمین‌کننده اضافه می‌شود.'],
  },
  {
    id: 'suppliers',
    title: 'تأمین‌کنندگان',
    icon: <Landmark size={20} />,
    color: 'from-sky-500 to-blue-500',
    description: 'مدیریت اطلاعات تأمین‌کنندگان و حساب‌های مالی آنها.',
    steps: [
      'برای افزودن تأمین‌کننده جدید، دکمه مربوطه را بزنید.',
      'نام، شرکت و شماره تماس را وارد کنید.',
      'مجموع خریدها و مبالغ پرداختی به‌صورت خودکار محاسبه می‌شود.',
    ],
  },
  {
    id: 'returns',
    title: 'برگشتی‌ها',
    icon: <RotateCcw size={20} />,
    color: 'from-rose-500 to-pink-500',
    description: 'ثبت کالاهای مرجوعی و مدیریت فرآیند بازگشت محصولات.',
    steps: [
      'فاکتور فروش مربوطه را انتخاب کنید.',
      'محصولات مرجوعی و تعداد آنها را مشخص کنید.',
      'مبلغ بازپرداخت محاسبه و موجودی به‌روز می‌شود.',
    ],
  },
  {
    id: 'expenses',
    title: 'هزینه‌ها',
    icon: <Receipt size={20} />,
    color: 'from-red-500 to-rose-500',
    description: 'ثبت و پیگیری هزینه‌های جاری مغازه مانند اجاره، حقوق و غیره.',
    steps: [
      'دکمه «هزینه جدید» را بزنید.',
      'دسته‌بندی هزینه (اجاره، حقوق، حمل‌ونقل و...) را انتخاب کنید.',
      'مبلغ و توضیحات را وارد کنید.',
      'تاریخ هزینه را مشخص کنید.',
    ],
  },
  {
    id: 'neighbors',
    title: 'حساب همسایه‌ها',
    icon: <Shield size={20} />,
    color: 'from-indigo-500 to-violet-500',
    description: 'مدیریت حساب‌های بین‌المغازه‌ای شامل امانات و قرضه‌ها.',
    steps: [
      'همسایه (مغازه مقابل) را ثبت کنید.',
      'تراکنش‌های امانت‌دهی و قرض‌گیری را ثبت کنید.',
      'وضعیت هر تراکنش (فعال/تسویه‌شده) قابل پیگیری است.',
    ],
  },
  {
    id: 'reports',
    title: 'گزارشات',
    icon: <BarChart3 size={20} />,
    color: 'from-cyan-500 to-sky-500',
    description: 'گزارش‌های مالی جامع شامل سود و زیان، فروش و هزینه‌ها.',
    steps: [
      'بازه زمانی مورد نظر را با فیلتر 7D، 30D یا ALL انتخاب کنید.',
      'یا از «بازه دلخواه» تاریخ شروع و پایان را تعیین کنید.',
      'تب «ژورنال» تمام تراکنش‌ها را به صورت لیست نشان می‌دهد.',
      'تب «خلاصه وضعیت» نمودارها و آمار کلی را نمایش می‌دهد.',
      'دکمه «چاپ گزارش» برای پرینت گزارش مالی استفاده می‌شود.',
    ],
  },
  {
    id: 'users',
    title: 'مدیریت کاربران',
    icon: <UserCog size={20} />,
    color: 'from-fuchsia-500 to-pink-500',
    description: 'مدیریت کاربران سیستم و تعیین نقش‌ها (مدیر، فروشنده، انبار‌دار).',
    steps: [
      'فقط کاربران با نقش «مدیر» به این بخش دسترسی دارند.',
      'نقش هر کاربر قابل تغییر است: مدیر، فروشنده یا انبار‌دار.',
      'فعال/غیرفعال کردن حساب کاربران از این بخش انجام می‌شود.',
    ],
    tips: [
      'فروشنده: فقط دسترسی به ثبت فروش و مشاهده محصولات.',
      'انبار‌دار: دسترسی به مدیریت انبار و محصولات.',
      'مدیر: دسترسی کامل به تمام بخش‌ها.',
    ],
  },
  {
    id: 'settings',
    title: 'تنظیمات',
    icon: <Settings size={20} />,
    color: 'from-gray-500 to-slate-500',
    description: 'تنظیمات سیستم شامل واحدهای اندازه‌گیری، پروفایل و امنیت.',
    steps: [
      'واحدهای اندازه‌گیری (عدد، کارتن، کیلو و...) را تعریف کنید.',
      'نام کاربری و شماره تماس خود را ویرایش کنید.',
      'ایمیل و رمز عبور قابل تغییر هستند.',
      'آیکون پنل مدیریت (لوگو) قابل تنظیم است.',
    ],
  },
];

const HelpGuide = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setExpandedId(prev => prev === id ? null : id);
  };

  return (
    <div className="glass-card p-6 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <BookOpen size={20} className="text-primary" />
        <h2 className="section-title !mb-0">راهنمای استفاده از سیستم</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        برای آشنایی با هر بخش سیستم، روی عنوان آن کلیک کنید تا توضیحات کامل نمایش داده شود.
      </p>

      <div className="space-y-2">
        {guideSections.map((section) => (
          <div
            key={section.id}
            className="rounded-xl border border-border overflow-hidden transition-all duration-200 hover:border-primary/30"
          >
            {/* Header */}
            <button
              onClick={() => toggle(section.id)}
              className="w-full flex items-center gap-3 p-4 text-right hover:bg-muted/50 transition-colors"
            >
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${section.color} flex items-center justify-center text-white flex-shrink-0`}>
                {section.icon}
              </div>
              <div className="flex-1 text-right">
                <h3 className="font-semibold text-foreground text-sm">{section.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-1">{section.description}</p>
              </div>
              <div className="text-muted-foreground flex-shrink-0">
                {expandedId === section.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Content */}
            {expandedId === section.id && (
              <div className="px-4 pb-4 pt-0 border-t border-border/50 animate-in fade-in duration-200">
                <p className="text-sm text-foreground/80 mt-3 mb-3">{section.description}</p>
                
                <div className="space-y-1.5 mb-3">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider">مراحل استفاده:</h4>
                  <ol className="space-y-1.5 pr-1">
                    {section.steps.map((step, i) => (
                      <li key={i} className="flex gap-2 text-sm text-foreground/80">
                        <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {section.tips && section.tips.length > 0 && (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                    <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-1.5 flex items-center gap-1">
                      <HelpCircle size={13} />
                      نکات مهم:
                    </h4>
                    <ul className="space-y-1">
                      {section.tips.map((tip, i) => (
                        <li key={i} className="text-xs text-foreground/70 flex gap-1.5">
                          <span className="text-amber-500">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default HelpGuide;
