import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Globe, Type, DollarSign, Edit2, Save, X, Plus, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface Props {
  userId?: string;
}

const LandingCMSInline = ({ userId }: Props) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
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
    { name: 'ماهانه محدود', price: 1500, period: 'AFN / ماهانه', desc: 'مناسب کسب‌وکارهای کوچک', features: ['محصولات محدود', '1 انبار', 'گزارشات پایه', '1 کاربر', 'پشتیبانی عادی'], highlighted: false },
    { name: 'ماهانه نامحدود', price: 3000, period: 'AFN / ماهانه', desc: 'محبوب‌ترین انتخاب کسب‌وکارها', features: ['محصولات نامحدود', '3 انبار', 'گزارشات پیشرفته', '3 کاربر', 'پشتیبانی اولویت‌دار', 'فاکتور سفارشی'], highlighted: true },
    { name: 'خرید کامل سیستم', price: 0, period: 'یکبار پرداخت', desc: 'برای سازمان‌های بزرگ', features: ['همه امکانات نامحدود', 'کاربران نامحدود', 'نصب اختصاصی', 'پشتیبانی ۲۴/۷', 'آموزش اختصاصی', 'بکاپ خودکار'], highlighted: false },
  ]);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    setLoading(true);
    try {
      const [heroRes, featuresRes, pricingRes] = await Promise.all([
        supabase.from('landing_page_content').select('content').eq('section_key', 'hero').single(),
        supabase.from('landing_page_content').select('content').eq('section_key', 'features').single(),
        supabase.from('landing_page_content').select('content').eq('section_key', 'pricing').single(),
      ]);

      if (heroRes.data?.content) setHeroContent(heroRes.data.content as any);
      if (featuresRes.data?.content) {
        const fc = featuresRes.data.content as any;
        setFeaturesContent(Array.isArray(fc) ? fc : Array.isArray(fc.items) ? fc.items : []);
      }
      if (pricingRes.data?.content) {
        const pc = pricingRes.data.content as any;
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
    } catch {
      console.log('Using default content');
    } finally {
      setLoading(false);
    }
  };

  const saveSection = async (section: string, content: any) => {
    setSaving(section);
    try {
      const { error } = await supabase.from('landing_page_content').upsert(
        { section_key: section, content, updated_by: userId },
        { onConflict: 'section_key' }
      );
      if (error) throw error;
      toast.success('تغییرات با موفقیت ذخیره شد و در سایت اعمال می‌شود');
      setEditingSection(null);
    } catch (error: any) {
      toast.error(error.message || 'خطا در ذخیره');
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isEditing = (section: string) => editingSection === section;

  return (
    <div className="space-y-5">
      {/* Hero Section */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
              <Globe className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm">بخش معرفی (Hero)</h3>
              <p className="text-[11px] text-muted-foreground">عنوان اصلی و توضیحات صفحه ورود</p>
            </div>
          </div>
          {isEditing('hero') ? (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setEditingSection(null); loadContent(); }} className="rounded-xl">
                <X className="w-4 h-4 ml-1" /> انصراف
              </Button>
              <Button size="sm" onClick={() => saveSection('hero', heroContent)} disabled={!!saving} className="rounded-xl">
                {saving === 'hero' ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Save className="w-4 h-4 ml-1" />}
                ذخیره
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditingSection('hero')} className="rounded-xl">
              <Edit2 className="w-4 h-4 ml-1" /> ویرایش
            </Button>
          )}
        </div>
        <div className="p-5 space-y-4">
          {isEditing('hero') ? (
            <>
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">عنوان اصلی</label>
                <Input value={heroContent.title} onChange={e => setHeroContent({ ...heroContent, title: e.target.value })} className="rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">زیرعنوان</label>
                <Input value={heroContent.subtitle} onChange={e => setHeroContent({ ...heroContent, subtitle: e.target.value })} className="rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">توضیحات</label>
                <Textarea value={heroContent.description} onChange={e => setHeroContent({ ...heroContent, description: e.target.value })} className="rounded-xl resize-none" rows={3} />
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="bg-muted/30 rounded-xl p-4">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">عنوان</p>
                <p className="font-bold text-foreground">{heroContent.title}</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-4">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">زیرعنوان</p>
                <p className="font-bold text-foreground">{heroContent.subtitle}</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-4">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">توضیحات</p>
                <p className="text-sm text-foreground">{heroContent.description}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
              <Type className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm">ویژگی‌ها و امکانات</h3>
              <p className="text-[11px] text-muted-foreground">لیست ویژگی‌های نمایشی در صفحه اصلی</p>
            </div>
          </div>
          {isEditing('features') ? (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setEditingSection(null); loadContent(); }} className="rounded-xl">
                <X className="w-4 h-4 ml-1" /> انصراف
              </Button>
              <Button size="sm" onClick={() => saveSection('features', featuresContent)} disabled={!!saving} className="rounded-xl">
                {saving === 'features' ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Save className="w-4 h-4 ml-1" />}
                ذخیره
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditingSection('features')} className="rounded-xl">
              <Edit2 className="w-4 h-4 ml-1" /> ویرایش
            </Button>
          )}
        </div>
        <div className="p-5">
          {isEditing('features') ? (
            <div className="space-y-3">
              {featuresContent.map((feature, idx) => (
                <div key={idx} className="bg-muted/30 rounded-xl p-4 space-y-3 relative group">
                  <button
                    onClick={() => setFeaturesContent(featuresContent.filter((_, i) => i !== idx))}
                    className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 rounded-lg p-1.5 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <Input
                    value={feature.title}
                    onChange={e => {
                      const updated = [...featuresContent];
                      updated[idx] = { ...updated[idx], title: e.target.value };
                      setFeaturesContent(updated);
                    }}
                    placeholder="عنوان ویژگی"
                    className="rounded-xl font-bold"
                  />
                  <Textarea
                    value={feature.description}
                    onChange={e => {
                      const updated = [...featuresContent];
                      updated[idx] = { ...updated[idx], description: e.target.value };
                      setFeaturesContent(updated);
                    }}
                    placeholder="توضیحات"
                    className="rounded-xl resize-none"
                    rows={2}
                  />
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFeaturesContent([...featuresContent, { title: '', description: '' }])}
                className="rounded-xl w-full border-dashed"
              >
                <Plus className="w-4 h-4 ml-1" /> افزودن ویژگی
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {featuresContent.map((feature, idx) => (
                <div key={idx} className="bg-muted/30 rounded-xl p-4">
                  <p className="font-bold text-foreground text-sm mb-1">{feature.title}</p>
                  <p className="text-xs text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pricing Section */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm">پلن‌ها و قیمت‌گذاری</h3>
              <p className="text-[11px] text-muted-foreground">بسته‌های اشتراک نمایشی در سایت</p>
            </div>
          </div>
          {isEditing('pricing') ? (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setEditingSection(null); loadContent(); }} className="rounded-xl">
                <X className="w-4 h-4 ml-1" /> انصراف
              </Button>
              <Button size="sm" onClick={() => saveSection('pricing', pricingContent)} disabled={!!saving} className="rounded-xl">
                {saving === 'pricing' ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Save className="w-4 h-4 ml-1" />}
                ذخیره
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditingSection('pricing')} className="rounded-xl">
              <Edit2 className="w-4 h-4 ml-1" /> ویرایش
            </Button>
          )}
        </div>
        <div className="p-5">
          {isEditing('pricing') ? (
            <div className="space-y-4">
              {pricingContent.map((plan, idx) => (
                <div key={idx} className="bg-muted/30 rounded-xl p-4 space-y-3 relative group">
                  <button
                    onClick={() => setPricingContent(pricingContent.filter((_, i) => i !== idx))}
                    className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 rounded-lg p-1.5 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground mb-1">نام بسته</label>
                      <Input
                        value={plan.name}
                        onChange={e => {
                          const updated = [...pricingContent];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setPricingContent(updated);
                        }}
                        className="rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground mb-1">قیمت (AFN)</label>
                      <Input
                        type="number"
                        value={plan.price}
                        onChange={e => {
                          const updated = [...pricingContent];
                          updated[idx] = { ...updated[idx], price: parseInt(e.target.value) || 0 };
                          setPricingContent(updated);
                        }}
                        className="rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground mb-1">دوره پرداخت</label>
                      <Input
                        value={plan.period}
                        onChange={e => {
                          const updated = [...pricingContent];
                          updated[idx] = { ...updated[idx], period: e.target.value };
                          setPricingContent(updated);
                        }}
                        placeholder="مثلاً: AFN / ماهانه"
                        className="rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground mb-1">توضیح کوتاه</label>
                      <Input
                        value={plan.desc}
                        onChange={e => {
                          const updated = [...pricingContent];
                          updated[idx] = { ...updated[idx], desc: e.target.value };
                          setPricingContent(updated);
                        }}
                        placeholder="مثلاً: مناسب کسب‌وکارهای کوچک"
                        className="rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={plan.highlighted}
                      onChange={e => {
                        const updated = [...pricingContent];
                        updated[idx] = { ...updated[idx], highlighted: e.target.checked };
                        setPricingContent(updated);
                      }}
                      className="rounded"
                    />
                    <label className="text-[10px] font-bold text-muted-foreground">محبوب‌ترین (برجسته)</label>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground mb-1">ویژگی‌ها (هر خط یک ویژگی)</label>
                    <Textarea
                      value={plan.features.join('\n')}
                      onChange={e => {
                        const updated = [...pricingContent];
                        updated[idx] = { ...updated[idx], features: e.target.value.split('\n') };
                        setPricingContent(updated);
                      }}
                      className="rounded-xl resize-none text-xs"
                      rows={4}
                    />
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPricingContent([...pricingContent, { name: '', price: 0, period: 'AFN / ماهانه', desc: '', features: [''], highlighted: false }])}
                className="rounded-xl w-full border-dashed"
              >
                <Plus className="w-4 h-4 ml-1" /> افزودن بسته
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {pricingContent.map((plan, idx) => (
                <div key={idx} className="bg-muted/30 rounded-xl p-4 border border-border">
                  <p className="font-bold text-foreground">{plan.name}</p>
                  <p className="text-2xl font-black text-primary mt-2">
                    {plan.price === 0 ? 'توافقی' : `${plan.price.toLocaleString('en-US')} AFN`}
                  </p>
                  <ul className="mt-3 space-y-1">
                    {plan.features.filter(Boolean).map((f, fi) => (
                      <li key={fi} className="text-xs text-muted-foreground">• {f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LandingCMSInline;
