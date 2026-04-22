import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Globe, Edit2, Image, Type, DollarSign, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface LandingContent {
  hero_title?: string;
  hero_subtitle?: string;
  hero_description?: string;
  features?: Array<{ title: string; description: string }>;
  pricing?: Array<{ name: string; price: number; features: string[] }>;
}

const LandingPageCMS = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [heroContent, setHeroContent] = useState({
    title: 'مدیریت هوشمند',
    subtitle: 'کسب و کار شما',
    description: 'با سیستم یکپارچه ما، فروش، موجودی و مشتریان خود را به صورت حرفه‌ای مدیریت کنید',
  });

  const [featuresContent, setFeaturesContent] = useState([
    { title: 'کنترل دسترسی هوشمند', description: 'مدیریت نقش‌های کاربری و سطوح دسترسی' },
    { title: 'مدیریت فروش و مشتریان', description: 'ثبت فاکتور، پیگیری بدهی و گزارشات' },
    { title: 'کنترل موجودی انبار', description: 'هشدار خودکار کمبود و گزارش موجودی' },
  ]);

  const [pricingContent, setPricingContent] = useState([
    {
      name: 'ماهانه محدود', price: 1500, period: 'AFN / ماهانه',
      desc: 'مناسب کسب‌وکارهای کوچک',
      features: ['محصولات محدود', '1 انبار', 'گزارشات پایه', '1 کاربر', 'پشتیبانی عادی'],
      highlighted: false,
    },
    {
      name: 'ماهانه نامحدود', price: 3000, period: 'AFN / ماهانه',
      desc: 'محبوب‌ترین انتخاب کسب‌وکارها',
      features: ['محصولات نامحدود', '3 انبار', 'گزارشات پیشرفته', '3 کاربر', 'پشتیبانی اولویت‌دار', 'فاکتور سفارشی'],
      highlighted: true,
    },
    {
      name: 'خرید کامل سیستم', price: 0, period: 'یکبار پرداخت',
      desc: 'برای سازمان‌های بزرگ',
      features: ['همه امکانات نامحدود', 'کاربران نامحدود', 'نصب اختصاصی', 'پشتیبانی ۲۴/۷', 'آموزش اختصاصی', 'بکاپ خودکار'],
      highlighted: false,
    },
  ]);

  // Check super admin
  useEffect(() => {
    const checkSuperAdmin = async () => {
      if (!user?.id) {
        navigate('/super-admin/login');
        return;
      }

      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (data?.role !== 'super_admin') {
        navigate('/super-admin/login');
      }
    };

    checkSuperAdmin();
  }, [user, navigate]);

  // Load content from database
  useEffect(() => {
    const loadContent = async () => {
      try {
        const { data: heroData } = await supabase
          .from('landing_page_content')
          .select('content')
          .eq('section_key', 'hero')
          .single();

        if (heroData?.content) {
          setHeroContent(heroData.content as any);
        }

        const { data: featuresData } = await supabase
          .from('landing_page_content')
          .select('content')
          .eq('section_key', 'features')
          .single();

        if (featuresData?.content) {
          const fc = featuresData.content as any;
          // Handle both formats: { items: [...] } or direct array
          setFeaturesContent(Array.isArray(fc) ? fc : Array.isArray(fc.items) ? fc.items : []);
        }

        const { data: pricingData } = await supabase
          .from('landing_page_content')
          .select('content')
          .eq('section_key', 'pricing')
          .single();

        if (pricingData?.content) {
          const pc = pricingData.content as any;
          const plans = Array.isArray(pc) ? pc : Array.isArray(pc.plans) ? pc.plans : [];
          setPricingContent(plans.map((p: any) => ({
            name: p.name || '',
            price: p.price ?? 0,
            period: p.period || (p.price === 0 ? 'یکبار پرداخت' : 'AFN / ماهانه'),
            desc: p.desc || '',
            features: p.features || [],
            highlighted: p.highlighted ?? false,
          })));
        }
      } catch (error) {
        console.log('No existing content, using defaults');
      }
    };

    loadContent();
  }, []);

  const saveSection = async (section: string, content: any) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('landing_page_content')
        .upsert({
          section_key: section,
          content,
          updated_by: user?.id,
        }, {
          onConflict: 'section_key',
        });

      if (error) throw error;
      toast.success('بخش با موفقیت ذخیره شد');
      setEditingSection(null);
    } catch (error: any) {
      toast.error(error.message || 'خطا در ذخیره‌سازی');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-6" dir="rtl">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-foreground mb-2">ویرایشگر صفحه لندینگ</h1>
          <p className="text-muted-foreground">محتوای صفحه ورود را مدیریت کنید</p>
        </div>

        {/* Sections Grid */}
        <div className="grid gap-6">
          {/* Hero Section */}
          <div className="bg-card border-2 border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Globe className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-foreground">بخش معرفی (Hero)</h2>
              </div>
              <Button
                onClick={() => setEditingSection('hero')}
                variant="outline"
                size="sm"
              >
                <Edit2 className="w-4 h-4 ml-2" />
                ویرایش
              </Button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-muted-foreground mb-1">عنوان</p>
                <p className="font-semibold text-foreground">{heroContent.title}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">زیرعنوان</p>
                <p className="font-semibold text-foreground">{heroContent.subtitle}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">توضیح</p>
                <p className="text-foreground line-clamp-2">{heroContent.description}</p>
              </div>
            </div>
          </div>

          {/* Features Section */}
          <div className="bg-card border-2 border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <Type className="w-5 h-5 text-success" />
                </div>
                <h2 className="text-xl font-bold text-foreground">ویژگی‌ها</h2>
              </div>
              <Button
                onClick={() => setEditingSection('features')}
                variant="outline"
                size="sm"
              >
                <Edit2 className="w-4 h-4 ml-2" />
                ویرایش
              </Button>
            </div>

            <div className="space-y-3">
              {featuresContent.map((feature, idx) => (
                <div key={idx} className="p-3 bg-muted/50 rounded-lg">
                  <p className="font-semibold text-foreground text-sm">{feature.title}</p>
                  <p className="text-muted-foreground text-xs mt-1">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Section */}
          <div className="bg-card border-2 border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-warning" />
                </div>
                <h2 className="text-xl font-bold text-foreground">قیمت‌گذاری</h2>
              </div>
              <Button
                onClick={() => setEditingSection('pricing')}
                variant="outline"
                size="sm"
              >
                <Edit2 className="w-4 h-4 ml-2" />
                ویرایش
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pricingContent.map((plan, idx) => (
                <div key={idx} className="p-4 bg-muted/50 rounded-lg border border-border">
                  <p className="font-bold text-foreground">{plan.name}</p>
                  <p className="text-2xl font-black text-primary mt-2">
                    {plan.price === 0 ? 'توافقی' : `${plan.price.toLocaleString('en-US')} AFN`}
                  </p>
                  <ul className="mt-3 space-y-1">
                    {plan.features.map((feature, fidx) => (
                      <li key={fidx} className="text-xs text-muted-foreground">• {feature}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Edit Dialog */}
        {editingSection && (
          <Dialog open={!!editingSection} onOpenChange={() => setEditingSection(null)}>
            <DialogContent dir="rtl" className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>ویرایش {editingSection === 'hero' ? 'معرفی' : editingSection === 'features' ? 'ویژگی‌ها' : 'قیمت‌گذاری'}</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {editingSection === 'hero' && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-bold">عنوان</label>
                      <input
                        type="text"
                        value={heroContent.title}
                        onChange={(e) => setHeroContent({ ...heroContent, title: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg bg-muted border-2 border-border focus:border-primary outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold">زیرعنوان</label>
                      <input
                        type="text"
                        value={heroContent.subtitle}
                        onChange={(e) => setHeroContent({ ...heroContent, subtitle: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg bg-muted border-2 border-border focus:border-primary outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold">توضیح</label>
                      <textarea
                        value={heroContent.description}
                        onChange={(e) => setHeroContent({ ...heroContent, description: e.target.value })}
                        className="w-full h-24 px-3 py-2 rounded-lg bg-muted border-2 border-border focus:border-primary outline-none resize-none"
                      />
                    </div>
                  </>
                )}

                {editingSection === 'features' && (
                  <div className="space-y-4">
                    {featuresContent.map((feature, idx) => (
                      <div key={idx} className="space-y-2 p-4 bg-muted/50 rounded-lg border border-border">
                        <input
                          type="text"
                          value={feature.title}
                          onChange={(e) => {
                            const updated = [...featuresContent];
                            updated[idx].title = e.target.value;
                            setFeaturesContent(updated);
                          }}
                          placeholder="عنوان"
                          className="w-full h-10 px-3 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-sm"
                        />
                        <textarea
                          value={feature.description}
                          onChange={(e) => {
                            const updated = [...featuresContent];
                            updated[idx].description = e.target.value;
                            setFeaturesContent(updated);
                          }}
                          placeholder="توضیح"
                          className="w-full h-16 px-3 py-2 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-sm resize-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {editingSection === 'pricing' && (
                  <div className="space-y-4">
                    {pricingContent.map((plan, idx) => (
                      <div key={idx} className="space-y-2 p-4 bg-muted/50 rounded-lg border border-border">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-bold">نام بسته</label>
                            <input type="text" value={plan.name}
                              onChange={(e) => { const u = [...pricingContent]; u[idx] = { ...u[idx], name: e.target.value }; setPricingContent(u); }}
                              className="w-full h-10 px-3 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-sm" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold">قیمت (AFN)</label>
                            <input type="number" value={plan.price}
                              onChange={(e) => { const u = [...pricingContent]; u[idx] = { ...u[idx], price: parseInt(e.target.value) || 0 }; setPricingContent(u); }}
                              className="w-full h-10 px-3 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-sm" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-bold">دوره پرداخت</label>
                            <input type="text" value={plan.period}
                              onChange={(e) => { const u = [...pricingContent]; u[idx] = { ...u[idx], period: e.target.value }; setPricingContent(u); }}
                              placeholder="مثلاً: AFN / ماهانه"
                              className="w-full h-10 px-3 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-sm" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold">توضیح کوتاه</label>
                            <input type="text" value={plan.desc}
                              onChange={(e) => { const u = [...pricingContent]; u[idx] = { ...u[idx], desc: e.target.value }; setPricingContent(u); }}
                              placeholder="مثلاً: مناسب کسب‌وکارهای کوچک"
                              className="w-full h-10 px-3 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-sm" />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={plan.highlighted}
                            onChange={(e) => { const u = [...pricingContent]; u[idx] = { ...u[idx], highlighted: e.target.checked }; setPricingContent(u); }}
                            className="rounded" />
                          <label className="text-xs font-bold">محبوب‌ترین (برجسته)</label>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold">ویژگی‌ها (هر خط یک ویژگی)</label>
                          <textarea value={plan.features.join('\n')}
                            onChange={(e) => { const u = [...pricingContent]; u[idx] = { ...u[idx], features: e.target.value.split('\n') }; setPricingContent(u); }}
                            className="w-full h-24 px-3 py-2 rounded-lg bg-background border-2 border-border focus:border-primary outline-none text-xs resize-none" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setEditingSection(null)}
                  className="flex-1"
                >
                  انصراف
                </Button>
                <Button
                  onClick={() => {
                    if (editingSection === 'hero') {
                      saveSection('hero', heroContent);
                    } else if (editingSection === 'features') {
                      saveSection('features', featuresContent);
                    } else if (editingSection === 'pricing') {
                      saveSection('pricing', pricingContent);
                    }
                  }}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                      در حال ذخیره...
                    </>
                  ) : (
                    'ذخیره'
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
};

export default LandingPageCMS;
