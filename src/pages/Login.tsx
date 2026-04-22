import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { LogIn, Mail, Lock, ArrowLeft, Shield, ShoppingCart, Package } from 'lucide-react';
import VLogo from '@/components/VLogo';
import { loginSchema, validateForm } from '@/lib/validation';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validation = validateForm(loginSchema, { email, password });
    if (!validation.success) {
      (validation as { success: false; errors: string[] }).errors.forEach(err => toast.error(err));
      return;
    }
    const validData = (validation as { success: true; data: { email: string; password: string } }).data;
    
    setLoading(true);

    const { error } = await signIn(validData.email, validData.password);
    
    if (error) {
      toast.error('خطا در ورود', {
        description: error.message,
      });
    } else {
      toast.success('خوش آمدید!');
      
      // Check user role to determine redirect
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', currentUser.id)
          .single();
        
        if (roleData?.role === 'super_admin') {
          navigate('/super-admin/dashboard');
        } else {
          navigate('/dashboard');
        }
      } else {
        navigate('/dashboard');
      }
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Side - Hero Section with solid dark background for readability */}
      <div className="hidden lg:flex flex-col flex-1 relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950/90 to-slate-900">
        {/* Subtle decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 right-10 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-80 h-80 bg-success/15 rounded-full blur-3xl" />
        </div>
        
        {/* Content */}
        <div className="relative z-10 flex flex-col h-full p-10 xl:p-14">
          {/* Logo */}
          <VLogo size={52} light />
          
          {/* Main Content */}
          <div className="flex-1 flex flex-col justify-center py-10">
            <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4">
              مدیریت حرفه‌ای
            </h1>
            <h2 className="text-3xl xl:text-4xl font-bold text-success leading-tight mb-8">
              کسب و کار شما
            </h2>
            
            <p className="text-lg xl:text-xl text-slate-300 mb-12 max-w-md leading-relaxed">
              با سیستم یکپارچه ما، فروش، موجودی و مشتریان خود را به صورت حرفه‌ای مدیریت کنید
            </p>
            
            {/* Feature List */}
            <div className="space-y-5">
              <FeatureItem 
                icon={<Shield className="w-6 h-6" />}
                title="کنترل دسترسی هوشمند"
                description="مدیریت نقش‌های کاربری و سطوح دسترسی"
                colorClass="bg-primary text-white"
              />
              <FeatureItem 
                icon={<ShoppingCart className="w-6 h-6" />}
                title="مدیریت فروش و مشتریان"
                description="ثبت فاکتور، پیگیری بدهی و گزارشات"
                colorClass="bg-success text-white"
              />
              <FeatureItem 
                icon={<Package className="w-6 h-6" />}
                title="کنترل موجودی انبار"
                description="هشدار خودکار کمبود و گزارش موجودی"
                colorClass="bg-warning text-white"
              />
            </div>
          </div>
          
          {/* Footer */}
          <div className="text-slate-500 text-base">
            © ۱۴۰۴ تمامی حقوق محفوظ است
          </div>
        </div>
      </div>
      
      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-gradient-to-b from-background to-muted/30">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-10 flex justify-center">
            <VLogo size={44} />
          </div>
          
          {/* Form Card */}
          <div className="relative">
            {/* Decorative gradient behind card */}
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-success/20 to-primary/20 rounded-[2rem] blur-xl opacity-50" />
            
            <div className="relative bg-card/80 backdrop-blur-xl rounded-[1.75rem] border border-border/50 p-8 shadow-2xl shadow-primary/5">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="flex justify-center mb-5">
                  <VLogo size={56} iconOnly />
                </div>
                <h1 className="text-2xl font-bold text-foreground mb-2">خوش آمدید!</h1>
                <p className="text-muted-foreground text-sm">برای ادامه وارد حساب کاربری خود شوید</p>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email Field */}
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Mail className="w-4 h-4 text-primary" />
                    ایمیل
                  </label>
                  <div className="relative group">
                    <input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-14 px-5 rounded-xl bg-muted/50 border-2 border-transparent 
                        focus:border-primary focus:bg-background transition-all duration-300
                        text-left placeholder:text-muted-foreground/50 text-foreground font-medium text-base
                        outline-none"
                      dir="ltr"
                      required
                    />
                  </div>
                </div>
                
                {/* Password Field */}
                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Lock className="w-4 h-4 text-primary" />
                    رمز عبور
                  </label>
                  <div className="relative group">
                    <input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-14 px-5 rounded-xl bg-muted/50 border-2 border-transparent 
                        focus:border-primary focus:bg-background transition-all duration-300
                        text-left placeholder:text-muted-foreground/50 text-foreground font-medium text-base
                        outline-none"
                      dir="ltr"
                      required
                    />
                  </div>
                </div>
                
                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 rounded-xl bg-gradient-to-r from-primary to-indigo-600 
                    text-white font-semibold text-base shadow-lg shadow-primary/25
                    hover:shadow-xl hover:shadow-primary/40 hover:scale-[1.02]
                    active:scale-[0.98] transition-all duration-300
                    disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100
                    flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <>
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      در حال ورود...
                    </>
                  ) : (
                    <>
                      ورود به حساب
                      <ArrowLeft className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>
              
            </div>
          </div>
          
          {/* Mobile Footer */}
          <p className="lg:hidden text-center text-muted-foreground text-sm mt-8">
            © ۱۴۰۴ تمامی حقوق محفوظ است
          </p>
        </div>
      </div>
    </div>
  );
};

// Feature Item Component with solid backgrounds for readability
const FeatureItem = ({ 
  icon, 
  title, 
  description,
  colorClass
}: { 
  icon: React.ReactNode; 
  title: string; 
  description: string;
  colorClass: string;
}) => (
  <div className="flex items-center gap-4 group">
    <div className={`w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ${colorClass}`}>
      {icon}
    </div>
    <div>
      <h3 className="text-white font-semibold text-base mb-0.5">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
    </div>
  </div>
);

export default Login;
