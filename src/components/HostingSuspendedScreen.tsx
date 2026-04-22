import { ShieldAlert, Phone, Mail, Globe } from 'lucide-react';

const HostingSuspendedScreen = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-destructive/5 flex items-center justify-center p-4" dir="rtl">
      <div className="max-w-lg w-full text-center space-y-8">
        {/* Icon */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-destructive/10 flex items-center justify-center">
          <ShieldAlert className="w-10 h-10 text-destructive" />
        </div>

        {/* Message */}
        <div className="space-y-3">
          <h1 className="text-2xl font-black text-foreground">سرویس میزبانی متوقف شده است</h1>
          <p className="text-muted-foreground leading-relaxed">
            دوره میزبانی و دامنه شما به پایان رسیده است. برای تمدید سرویس و دسترسی مجدد به سیستم، لطفاً با تیم پشتیبانی تماس بگیرید.
          </p>
        </div>

        {/* Contact Card */}
        <div className="bg-card border-2 border-border rounded-2xl p-6 space-y-4 text-sm">
          <h3 className="font-bold text-foreground text-base">اطلاعات تماس پشتیبانی</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 justify-center text-muted-foreground">
              <Phone className="w-4 h-4 text-primary" />
              <span dir="ltr">+93 792 668 880</span>
            </div>
            <div className="flex items-center gap-3 justify-center text-muted-foreground">
              <Mail className="w-4 h-4 text-primary" />
              <span dir="ltr">support@example.com</span>
            </div>
            <div className="flex items-center gap-3 justify-center text-muted-foreground">
              <Globe className="w-4 h-4 text-primary" />
              <span>تیم توسعه‌دهنده سیستم</span>
            </div>
          </div>
        </div>

        {/* Notice */}
        <p className="text-xs text-muted-foreground/70">
          تمامی داده‌های شما در امنیت کامل نگهداری شده و پس از تمدید سرویس، بدون هیچ تغییری در دسترس خواهد بود.
        </p>
      </div>
    </div>
  );
};

export default HostingSuspendedScreen;
