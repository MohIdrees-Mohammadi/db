import { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import {
  Package,
  ShoppingCart,
  Users,
  BarChart3,
  Shield,
  ArrowLeft,
  CheckCircle,
  Warehouse,
  Receipt,
  Phone,
  Mail,
  MapPin,
  TrendingUp,
  Star,
  Sparkles,
  ChevronDown,
  Zap,
  Globe,
  CreditCard,
  LayoutDashboard,
} from "lucide-react";
import VLogo from "@/components/VLogo";
import { supabase } from "@/integrations/supabase/client";
const defaultFeatures = [
  { icon: Package, title: "مدیریت موجودی", desc: "کنترل کامل انبار، محصولات و دسته‌بندی‌ها با هشدار موجودی کم" },
  { icon: ShoppingCart, title: "فروشات و خریدها", desc: "ثبت و پیگیری تمام فروشات نقدی و قسطی با فاکتور حرفه‌ای" },
  { icon: Users, title: "مشتریان و ضامنین", desc: "مدیریت کامل مشتریان، بدهی‌ها و ضامنین" },
  { icon: BarChart3, title: "گزارشات جامع", desc: "گزارشات مالی، فروش و سود با نمودارهای تعاملی و حرفه‌ای" },
  { icon: Warehouse, title: "چند انباری", desc: "مدیریت چندین انبار" },
  { icon: Shield, title: "امنیت و دسترسی", desc: "سطوح دسترسی مختلف برای ادمین، فروشنده و انبار‌دار" },
];

const featureIcons = [Package, ShoppingCart, Users, BarChart3, Warehouse, Shield];

const defaultPricingPlans = [
  {
    name: "ماهانه محدود", price: "1,500", period: "AFN / ماهانه",
    desc: "مناسب کسب‌وکارهای کوچک",
    features: ["محصولات محدود", "1 انبار", "گزارشات پایه", "1 کاربر", "پشتیبانی عادی"],
    highlighted: false, icon: Zap,
  },
  {
    name: "ماهانه نامحدود", price: "3,000", period: "AFN / ماهانه",
    desc: "محبوب‌ترین انتخاب کسب‌وکارها",
    features: ["محصولات نامحدود", "3 انبار", "گزارشات پیشرفته", "3 کاربر", "پشتیبانی اولویت‌دار", "فاکتور سفارشی"],
    highlighted: true, icon: Sparkles,
  },
  {
    name: "خرید کامل سیستم", price: "توافقی", period: "یکبار پرداخت",
    desc: "برای سازمان‌های بزرگ",
    features: ["همه امکانات نامحدود", "کاربران نامحدود", "نصب اختصاصی", "پشتیبانی ۲۴/۷", "آموزش اختصاصی", "بکاپ خودکار"],
    highlighted: false, icon: Globe,
  },
];

const pricingIcons = [Zap, Sparkles, Globe];

const stats = [
  { value: "+500", label: "کسب و کار فعال", icon: Users },
  { value: "+1M", label: "فاکتور صادر شده", icon: Receipt },
  { value: "99.9%", label: "آپ‌تایم سرور", icon: TrendingUp },
  { value: "24/7", label: "پشتیبانی", icon: Star },
];

// ── Hooks ──
function useTyping(text: string, speed = 120) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, index + 1));
      index++;
      if (index === text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);
  return displayed;
}

function useHiddenPinGate() {
  const [clicks, setClicks] = useState(0);
  const handleClick = () => {
    setClicks((c) => {
      if (c + 1 >= 5) { window.location.href = "/super-admin/pin"; return 0; }
      return c + 1;
    });
  };
  return handleClick;
}

// ── Animation helpers ──
const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease },
  }),
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i: number) => ({
    opacity: 1, scale: 1,
    transition: { duration: 0.5, delay: i * 0.08, ease },
  }),
};

function AnimatedSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <div ref={ref} className={className}>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.7, ease }}
      >
        {children}
      </motion.div>
    </div>
  );
}

function AnimatedCounter({ value }: { value: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const numMatch = value.match(/[\d,]+/);
  const prefix = value.replace(/[\d,]+.*/, "");
  const suffix = numMatch ? value.replace(/.*[\d,]/, "") : "";
  const numStr = numMatch ? numMatch[0].replace(/,/g, "") : "";
  const target = parseInt(numStr) || 0;
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView || !target) return;
    const duration = 1500;
    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [isInView, target]);

  if (!target) return <span ref={ref}>{value}</span>;
  return <span ref={ref}>{prefix}{count.toLocaleString()}{suffix}</span>;
}

// ── Glassmorphic card component for hero ──
function GlassCard({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotateX: 15 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1, delay, ease }}
      className={`rounded-2xl border backdrop-blur-xl ${className}`}
      style={{
        background: "linear-gradient(135deg, hsl(250 50% 40% / 0.25) 0%, hsl(250 50% 20% / 0.15) 100%)",
        borderColor: "hsl(250 50% 60% / 0.2)",
        boxShadow: "0 8px 32px hsl(250 80% 20% / 0.3), inset 0 1px 0 hsl(250 50% 80% / 0.1)",
      }}
    >
      {children}
    </motion.div>
  );
}

// ── Dark page styles ──
const darkBg = "linear-gradient(180deg, hsl(250 40% 6%) 0%, hsl(260 50% 4%) 40%, hsl(250 40% 6%) 100%)";
const sectionBg = "hsl(250 40% 5%)";
const sectionBgAlt = "hsl(250 35% 7%)";
const textLight = "hsl(250 20% 85%)";
const textMuted = "hsl(250 15% 55%)";
const borderGlass = "hsl(250 40% 20% / 0.5)";

// ── Main Component ──
const Landing = () => {
  const [contactForm, setContactForm] = useState({ name: "", phone: "", message: "" });
  const [scrolled, setScrolled] = useState(false);
  const typedText = useTyping("هوشمندانه مدیریت کنید");
  const handleSecretClick = useHiddenPinGate();

  // CMS content state
  const [cmsFeatures, setCmsFeatures] = useState<Array<{ title: string; description: string }> | null>(null);
  const [cmsPricing, setCmsPricing] = useState<Array<{ name: string; price: number; features: string[]; desc?: string; period?: string; highlighted?: boolean }> | null>(null);
  const [cmsHero, setCmsHero] = useState<{ title?: string; subtitle?: string; description?: string } | null>(null);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 80]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Load CMS content from database
  useEffect(() => {
    const loadCMS = async () => {
      try {
        const [heroRes, featuresRes, pricingRes] = await Promise.all([
          supabase.from('landing_page_content').select('content').eq('section_key', 'hero').single(),
          supabase.from('landing_page_content').select('content').eq('section_key', 'features').single(),
          supabase.from('landing_page_content').select('content').eq('section_key', 'pricing').single(),
        ]);
        if (heroRes.data?.content) setCmsHero(heroRes.data.content as any);
        if (featuresRes.data?.content) {
          const fc = featuresRes.data.content as any;
          setCmsFeatures(Array.isArray(fc) ? fc : Array.isArray(fc.items) ? fc.items : null);
        }
        if (pricingRes.data?.content) {
          const pc = pricingRes.data.content as any;
          setCmsPricing(Array.isArray(pc) ? pc : Array.isArray(pc.plans) ? pc.plans : null);
        }
      } catch {
        // Use defaults
      }
    };
    loadCMS();
  }, []);

  // Merge CMS content with defaults
  const features = useMemo(() => {
    if (!cmsFeatures) return defaultFeatures;
    return cmsFeatures.map((f, i) => ({
      icon: featureIcons[i % featureIcons.length],
      title: f.title,
      desc: f.description,
    }));
  }, [cmsFeatures]);

  const pricingPlans = useMemo(() => {
    if (!cmsPricing) return defaultPricingPlans;
    return cmsPricing.map((p, i) => ({
      name: p.name,
      price: p.price === 0 ? 'توافقی' : p.price.toLocaleString(),
      period: p.period || (p.price === 0 ? 'یکبار پرداخت' : 'AFN / ماهانه'),
      desc: p.desc || '',
      features: p.features.filter(Boolean),
      highlighted: p.highlighted ?? (i === 1),
      icon: pricingIcons[i % pricingIcons.length],
    }));
  }, [cmsPricing]);

  return (
    <div className="min-h-screen font-vazir" dir="rtl" style={{ background: darkBg }}>

      {/* ── Stars / Particles ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {[...Array(40)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: Math.random() * 2 + 1,
              height: Math.random() * 2 + 1,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              background: "hsl(250 60% 80%)",
            }}
            animate={{
              opacity: [0.1, 0.6, 0.1],
              scale: [1, 1.5, 1],
            }}
            transition={{
              duration: 3 + Math.random() * 4,
              repeat: Infinity,
              delay: Math.random() * 3,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* ── Navbar ── */}
      <motion.nav
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease }}
        className={`sticky top-0 z-50 border-b transition-all duration-500 ease-out ${
          scrolled
            ? "backdrop-blur-2xl shadow-lg"
            : "border-transparent"
        }`}
        style={{
          background: scrolled ? "hsl(250 40% 6% / 0.85)" : "transparent",
          borderColor: scrolled ? "hsl(250 40% 20% / 0.3)" : "transparent",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between" dir="ltr">
          {/* Logo on the left (LTR) */}
          <Link to="/" className="hover:opacity-80 transition-opacity flex-shrink-0">
            <VLogo size={40} light />
          </Link>
          
          {/* Navigation in the center */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium mx-auto" style={{ color: textMuted }}>
            {[
              { href: "#features", label: "امکانات" },
              { href: "#pricing", label: "قیمت‌ها" },
              { href: "#contact", label: "تماس" },
            ].map((link) => (
              <a key={link.href} href={link.href} className="hover:text-white transition-colors relative group">
                {link.label}
                <span className="absolute -bottom-0.5 right-0 left-0 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-right rounded-full" />
              </a>
            ))}
          </div>
          
          {/* Login button on the right (LTR) */}
          <Link
            to="/login"
            className="text-xs sm:text-sm px-5 sm:px-6 py-2.5 rounded-xl font-bold transition-all flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(260 80% 65%) 100%)",
              color: "white",
              boxShadow: "0 4px 20px hsl(var(--primary) / 0.4)",
            }}
          >
            ورود به سیستم
          </Link>
        </div>
      </motion.nav>

      {/* ── Hero ── */}
      <section ref={heroRef} className="relative overflow-hidden pt-12 sm:pt-20 pb-6 sm:pb-10">
        {/* Glow orbs */}
        <motion.div
          animate={{ scale: [1, 1.3, 1], x: [0, 40, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full blur-[120px] opacity-20"
          style={{ background: "hsl(var(--primary))" }}
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], y: [0, 40, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 3 }}
          className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] rounded-full blur-[100px] opacity-15"
          style={{ background: "hsl(260 80% 60%)" }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 sm:mb-16">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold mb-6 sm:mb-8"
              style={{
                background: "hsl(var(--primary) / 0.12)",
                border: "1px solid hsl(var(--primary) / 0.25)",
                color: "hsl(250 80% 75%)",
              }}
            >
              <motion.span animate={{ rotate: [0, 15, -15, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
              </motion.span>
              سیستم جامع مدیریت کسب و کار
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.5, ease }}
              className="font-black tracking-tight mb-5 sm:mb-6"
              style={{ lineHeight: 1.2 }}
            >
              <span className="block text-3xl sm:text-5xl lg:text-6xl mb-2 text-white">
                کسب و کار خود را
              </span>
              <span
                className="block text-3xl sm:text-5xl lg:text-[4rem]"
                style={{
                  background: "linear-gradient(135deg, hsl(250 80% 75%) 0%, hsl(280 80% 70%) 50%, hsl(var(--primary-glow)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {typedText}
                <motion.span
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  className="inline-block w-0.5 h-7 sm:h-10 align-middle mr-1"
                  style={{ background: "hsl(250 80% 75%)" }}
                />
              </span>
            </motion.h1>

            {/* Sub */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 }}
              className="text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed mb-8 sm:mb-10 px-2"
              style={{ color: textMuted }}
            >
              از مدیریت انبار و فروشات تا گزارشات مالی پیشرفته — همه چیز در یک پلتفرم ساده و قدرتمند
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.9 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4"
            >
              <motion.a
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.98 }}
                href="#contact"
                className="text-sm sm:text-base px-7 py-3.5 rounded-xl font-bold inline-flex items-center gap-2 w-full sm:w-auto justify-center"
                style={{
                  background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(260 80% 60%) 100%)",
                  color: "white",
                  boxShadow: "0 8px 32px hsl(var(--primary) / 0.4)",
                }}
              >
                همین حالا شروع کنید
                <ArrowLeft className="w-4 h-4" />
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                href="#features"
                className="flex items-center justify-center gap-2 text-sm sm:text-base font-bold px-7 py-3.5 rounded-xl border w-full sm:w-auto transition-colors"
                style={{
                  color: textLight,
                  borderColor: "hsl(250 30% 25%)",
                  background: "hsl(250 40% 15% / 0.3)",
                }}
              >
                مشاهده امکانات
                <motion.span animate={{ y: [0, 4, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                  <ChevronDown className="w-4 h-4" />
                </motion.span>
              </motion.a>
            </motion.div>
          </div>

          {/* ── Floating Glass Cards (replacing hero image) ── */}
          <motion.div style={{ y: heroY }} className="relative flex items-center justify-center h-[260px] sm:h-[340px] lg:h-[380px] perspective-[1200px]">
            {/* Back card */}
            <GlassCard delay={1.3} className="absolute w-[260px] sm:w-[340px] h-[160px] sm:h-[200px] p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "hsl(var(--primary) / 0.3)" }}>
                  <BarChart3 className="w-4 h-4 text-white/80" />
                </div>
                <span className="text-white/70 text-xs font-bold">گزارشات مالی</span>
              </div>
              <div className="space-y-2">
                {[75, 55, 90].map((w, i) => (
                  <motion.div
                    key={i}
                    initial={{ width: 0 }}
                    animate={{ width: `${w}%` }}
                    transition={{ duration: 1, delay: 1.8 + i * 0.15, ease }}
                    className="h-2 rounded-full"
                    style={{ background: `linear-gradient(90deg, hsl(var(--primary) / 0.6), hsl(260 80% 65% / ${0.3 + i * 0.2}))` }}
                  />
                ))}
              </div>
            </GlassCard>

            {/* Main card (front, slightly rotated) */}
            <GlassCard
              delay={1.1}
              className="absolute w-[280px] sm:w-[380px] h-[170px] sm:h-[220px] p-5 sm:p-7 translate-y-4 sm:translate-y-6 z-10"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(260 80% 60%) 100%)" }}>
                    <LayoutDashboard className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-white text-sm font-bold">داشبورد مدیریت</div>
                    <div className="text-white/40 text-[10px]">Valentra Enterprise</div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: "hsl(158 84% 42%)" }} />
                  <span className="w-2 h-2 rounded-full" style={{ background: "hsl(38 95% 52%)" }} />
                  <span className="w-2 h-2 rounded-full" style={{ background: "hsl(350 89% 55%)" }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "فروش امروز", val: "۲۴,۵۰۰" },
                  { label: "مشتریان", val: "۱,۲۳۴" },
                  { label: "سود خالص", val: "۸,۹۰۰" },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg p-2.5" style={{ background: "hsl(250 40% 20% / 0.4)" }}>
                    <div className="text-white/40 text-[9px] sm:text-[10px] mb-1">{item.label}</div>
                    <div className="text-white font-black text-sm sm:text-base font-inter">{item.val}</div>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Small floating card */}
            <motion.div
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 1.6, ease }}
              className="absolute -left-4 sm:left-[5%] lg:left-[15%] top-2 sm:top-4 z-20 rounded-xl border p-3 backdrop-blur-xl"
              style={{
                background: "linear-gradient(135deg, hsl(158 84% 42% / 0.2) 0%, hsl(158 84% 42% / 0.05) 100%)",
                borderColor: "hsl(158 84% 42% / 0.3)",
                boxShadow: "0 4px 20px hsl(158 84% 42% / 0.15)",
              }}
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4" style={{ color: "hsl(158 84% 52%)" }} />
                <span className="text-xs font-bold" style={{ color: "hsl(158 84% 65%)" }}>پرداخت موفق ✓</span>
              </div>
            </motion.div>

            {/* Another floating element */}
            <motion.div
              initial={{ opacity: 0, x: -60 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 1.8, ease }}
              animate-y
              className="absolute -right-2 sm:right-[8%] lg:right-[18%] bottom-8 sm:bottom-12 z-20 rounded-xl border p-3 backdrop-blur-xl"
              style={{
                background: "linear-gradient(135deg, hsl(var(--primary) / 0.2) 0%, hsl(var(--primary) / 0.05) 100%)",
                borderColor: "hsl(var(--primary) / 0.3)",
                boxShadow: "0 4px 20px hsl(var(--primary) / 0.15)",
              }}
            >
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="flex items-center gap-2"
              >
                <TrendingUp className="w-4 h-4" style={{ color: "hsl(250 80% 75%)" }} />
                <span className="text-xs font-bold" style={{ color: "hsl(250 80% 75%)" }}>+۲۷% رشد فروش</span>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="py-16 relative z-10 border-t border-b" style={{ background: sectionBgAlt, borderColor: borderGlass }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                custom={i}
                variants={scaleIn}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                whileHover={{ scale: 1.05, y: -4 }}
                className="text-center group p-4 rounded-2xl transition-colors cursor-default"
                style={{ background: "hsl(250 40% 12% / 0.5)" }}
              >
                <motion.div
                  whileHover={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.5 }}
                  className="mx-auto w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: "hsl(var(--primary) / 0.15)" }}
                >
                  <stat.icon className="w-6 h-6" style={{ color: "hsl(250 80% 75%)" }} />
                </motion.div>
                <div className="text-2xl sm:text-3xl font-black text-white font-inter tracking-tight">
                  <AnimatedCounter value={stat.value} />
                </div>
                <div className="text-xs sm:text-sm mt-1 font-medium" style={{ color: textMuted }}>
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 sm:py-32 relative overflow-hidden z-10" style={{ background: sectionBg }}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-[0.04]" style={{ background: "radial-gradient(circle, hsl(var(--primary)), transparent 70%)" }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <AnimatedSection className="text-center mb-16">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-4"
              style={{
                background: "hsl(var(--primary) / 0.12)",
                border: "1px solid hsl(var(--primary) / 0.25)",
                color: "hsl(250 80% 75%)",
              }}
            >
              <Sparkles className="w-3 h-3" /> امکانات پیشرفته
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white mb-4">همه آنچه نیاز دارید</h2>
            <p className="text-base max-w-xl mx-auto" style={{ color: textMuted }}>
              ابزارهای حرفه‌ای برای مدیریت موفق کسب و کار در افغانستان
            </p>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                whileHover={{ y: -6, transition: { duration: 0.3 } }}
                className="p-6 group relative overflow-hidden rounded-2xl border backdrop-blur-sm transition-all"
                style={{
                  background: "linear-gradient(135deg, hsl(250 40% 12% / 0.6) 0%, hsl(250 40% 8% / 0.4) 100%)",
                  borderColor: borderGlass,
                }}
              >
                {/* Hover glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" style={{ background: "hsl(var(--primary) / 0.04)" }} />
                <div className="absolute top-0 right-0 left-0 h-px transition-opacity duration-500 opacity-0 group-hover:opacity-100" style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary) / 0.5), transparent)" }} />

                <motion.div
                  whileHover={{ scale: 1.1, rotate: -6 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="relative mb-5 w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ background: "hsl(var(--primary) / 0.15)" }}
                >
                  <f.icon className="w-5 h-5" style={{ color: "hsl(250 80% 75%)" }} />
                </motion.div>
                <h3 className="relative text-base font-bold text-white mb-2">{f.title}</h3>
                <p className="relative text-sm leading-relaxed" style={{ color: textMuted }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 sm:py-32 relative overflow-hidden z-10" style={{ background: sectionBgAlt }}>
        <div className="absolute inset-0 opacity-40" style={{ background: "radial-gradient(ellipse at top, hsl(var(--primary) / 0.06), transparent 60%)" }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <AnimatedSection className="text-center mb-16">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-4"
              style={{
                background: "hsl(var(--primary) / 0.12)",
                border: "1px solid hsl(var(--primary) / 0.25)",
                color: "hsl(250 80% 75%)",
              }}
            >
              <Zap className="w-3 h-3" /> قیمت‌گذاری شفاف
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white mb-4">پلان مناسب خود را انتخاب کنید</h2>
            <p className="text-base max-w-lg mx-auto" style={{ color: textMuted }}>
              بدون هزینه پنهان — فقط ارزش واقعی برای کسب‌وکار شما
            </p>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 max-w-5xl mx-auto items-stretch">
            {pricingPlans.map((plan, i) => (
              <motion.div
                key={plan.name}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                whileHover={{ y: -8, transition: { duration: 0.3, ease: "easeOut" } }}
                className={`relative rounded-2xl p-5 sm:p-7 border-2 transition-all flex flex-col backdrop-blur-sm ${
                  plan.highlighted ? "sm:scale-[1.03]" : ""
                }`}
                style={{
                  background: plan.highlighted
                    ? "linear-gradient(135deg, hsl(250 50% 15% / 0.8) 0%, hsl(250 40% 10% / 0.6) 100%)"
                    : "linear-gradient(135deg, hsl(250 40% 10% / 0.5) 0%, hsl(250 40% 8% / 0.3) 100%)",
                  borderColor: plan.highlighted ? "hsl(var(--primary) / 0.5)" : borderGlass,
                  boxShadow: plan.highlighted ? "0 0 40px hsl(var(--primary) / 0.15)" : "none",
                }}
              >
                {plan.highlighted && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <motion.span
                      animate={{ y: [0, -3, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      className="text-xs font-black px-4 py-1 rounded-full inline-block"
                      style={{
                        background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(260 80% 60%) 100%)",
                        color: "white",
                        boxShadow: "0 4px 20px hsl(var(--primary) / 0.4)",
                      }}
                    >
                      ⭐ محبوب‌ترین
                    </motion.span>
                  </div>
                )}

                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ background: "hsl(var(--primary) / 0.15)" }}>
                  <plan.icon className="w-5 h-5" style={{ color: "hsl(250 80% 75%)" }} />
                </div>

                <h3 className="text-lg font-black text-white">{plan.name}</h3>
                <p className="text-xs mt-1 mb-4" style={{ color: textMuted }}>{plan.desc}</p>

                <div className="flex items-baseline gap-1.5 mb-5">
                  <span className="text-4xl font-black text-white font-inter">{plan.price}</span>
                  <span className="text-xs font-medium" style={{ color: textMuted }}>{plan.period}</span>
                </div>

                <div className="w-full h-px mb-5" style={{ background: borderGlass }} />

                <ul className="space-y-3 flex-1">
                  {plan.features.map((f, fi) => (
                    <motion.li
                      key={f}
                      initial={{ opacity: 0, x: 10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + fi * 0.05 }}
                      className="flex items-center gap-2.5 text-sm"
                      style={{ color: textLight }}
                    >
                      <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: "hsl(158 84% 52%)" }} />
                      {f}
                    </motion.li>
                  ))}
                </ul>

                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  href="#contact"
                  className="mt-6 block text-center rounded-xl py-3 font-bold text-sm transition-all"
                  style={
                    plan.highlighted
                      ? {
                          background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(260 80% 60%) 100%)",
                          color: "white",
                          boxShadow: "0 4px 20px hsl(var(--primary) / 0.3)",
                        }
                      : {
                          border: `1px solid ${borderGlass}`,
                          color: textLight,
                          background: "hsl(250 40% 15% / 0.3)",
                        }
                  }
                >
                  همین حالا شروع کنید
                </motion.a>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section id="contact" className="py-16 sm:py-24 lg:py-32 relative overflow-hidden z-10" style={{ background: sectionBg }}>
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full opacity-[0.04]" style={{ background: "radial-gradient(circle, hsl(var(--primary)), transparent 70%)" }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-start">
            {/* Info */}
            <AnimatedSection>
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-5"
                style={{
                  background: "hsl(var(--primary) / 0.12)",
                  border: "1px solid hsl(var(--primary) / 0.25)",
                  color: "hsl(250 80% 75%)",
                }}
              >
                <Phone className="w-3 h-3" /> تماس با ما
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-4">با ما در ارتباط باشید</h2>
              <p className="text-sm sm:text-base leading-relaxed max-w-md mb-8" style={{ color: textMuted }}>
                سوالی دارید؟ تیم پشتیبانی ما آماده کمک به شماست. همین حالا پیام دهید.
              </p>

              <div className="space-y-3">
                {[
                  { icon: Phone, label: "تلفن", value: "+93 747 877 421" },
                  { icon: Mail, label: "ایمیل", value: "mohidrees.mohammadi786@gmail.com" },
                  { icon: MapPin, label: "آدرس", value: "Kabul, Afghanistan" },
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    custom={i}
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    whileHover={{ x: -4, transition: { duration: 0.2 } }}
                    className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border backdrop-blur-sm transition-all"
                    style={{
                      background: "hsl(250 40% 12% / 0.5)",
                      borderColor: borderGlass,
                    }}
                    dir="ltr"
                  >
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "hsl(var(--primary) / 0.15)" }}>
                      <item.icon className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "hsl(250 80% 75%)" }} />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="text-[10px] sm:text-[11px] font-medium mb-0.5" style={{ color: textMuted }}>{item.label}</div>
                      <div className="font-bold text-xs sm:text-sm font-mono truncate text-white">{item.value}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </AnimatedSection>

            {/* Form */}
            <motion.form
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.7, ease }}
              onSubmit={(e) => {
                e.preventDefault();
                alert(`پیام شما ارسال شد!\nنام: ${contactForm.name}\nتلفن: ${contactForm.phone}\nپیام: ${contactForm.message}`);
                setContactForm({ name: "", phone: "", message: "" });
              }}
              className="rounded-2xl border p-5 sm:p-8 backdrop-blur-xl"
              style={{
                background: "linear-gradient(135deg, hsl(250 40% 12% / 0.6) 0%, hsl(250 40% 8% / 0.4) 100%)",
                borderColor: borderGlass,
              }}
            >
              <h3 className="text-lg sm:text-xl font-black text-white mb-6">ارسال پیام</h3>
              <div className="space-y-4 sm:space-y-5">
                {[
                  { label: "نام کامل", type: "text", key: "name" as const, placeholder: "نام خود را وارد کنید", dir: undefined },
                  { label: "تلفن", type: "tel", key: "phone" as const, placeholder: "+93 70 123 4567", dir: "ltr" as const },
                ].map((field) => (
                  <div key={field.key} className="space-y-2">
                    <label className="block text-xs sm:text-sm font-bold mb-1.5" style={{ color: textLight }}>{field.label}</label>
                    <input
                      type={field.type}
                      required
                      value={contactForm[field.key]}
                      onChange={(e) => setContactForm({ ...contactForm, [field.key]: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border text-white placeholder:text-white/30 transition-all text-base focus:outline-none"
                      style={{
                        background: "hsl(250 40% 10% / 0.6)",
                        borderColor: borderGlass,
                      }}
                      placeholder={field.placeholder}
                      dir={field.dir}
                    />
                  </div>
                ))}
                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-bold mb-1.5" style={{ color: textLight }}>پیام شما</label>
                  <textarea
                    required
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border text-white placeholder:text-white/30 transition-all text-base resize-none focus:outline-none"
                    style={{
                      background: "hsl(250 40% 10% / 0.6)",
                      borderColor: borderGlass,
                    }}
                    placeholder="پیام خود را بنویسید..."
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full py-3.5 rounded-xl font-bold text-sm text-white"
                  style={{
                    background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(260 80% 60%) 100%)",
                    boxShadow: "0 4px 20px hsl(var(--primary) / 0.3)",
                  }}
                >
                  ارسال پیام
                </motion.button>
              </div>
            </motion.form>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t py-8 sm:py-10 relative z-10" style={{ background: "hsl(250 40% 4%)", borderColor: borderGlass }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-5 sm:flex-row sm:justify-between sm:gap-4">
          <button
            onClick={handleSecretClick}
            className="flex items-center gap-2.5 select-none focus:outline-none order-1 hover:opacity-80 transition-opacity"
            aria-label="Valentra"
          >
            <VLogo size={32} light />
          </button>
          <p className="text-xs text-center order-3 sm:order-2" style={{ color: textMuted }}>
            &copy; {new Date().getFullYear()} تمامی حقوق محفوظ است — Valentra
          </p>
          <div className="flex items-center gap-5 text-xs order-2 sm:order-3" style={{ color: textMuted }}>
            <a href="#features" className="hover:text-white transition-colors">امکانات</a>
            <a href="#pricing" className="hover:text-white transition-colors">قیمت‌ها</a>
            <a href="#contact" className="hover:text-white transition-colors">تماس</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
