import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { LogIn, Mail, Lock, Sparkles, ArrowLeft, Crown } from 'lucide-react';

const SuperAdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if PIN is verified
    const pinVerified = sessionStorage.getItem('super_admin_pin_verified');
    if (!pinVerified) {
      navigate('/super-admin/pin');
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    let navigated = false;

    try {
      // Try to sign in
      const { error } = await signIn(email, password);

      if (error) {
        toast.error('خطا در ورود', {
          description: 'ایمیل یا رمز عبور نادرست است',
        });
        setLoading(false);
        return;
      }

      // Check if user is super admin
      const { data: userData } = await supabase.auth.getUser();
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userData.user?.id ?? '')
        .single();

      if (roleError || roleData?.role !== 'super_admin') {
        await supabase.auth.signOut();
        toast.error('دسترسی رد شد', {
          description: 'شما دسترسی سوپر ادمین ندارید',
        });
        setLoading(false);
        return;
      }

      navigated = true;
      toast.success('خوش آمدید!');
      navigate('/super-admin/dashboard');
    } catch (error) {
      toast.error('خطا در ورود');
    } finally {
      if (!navigated) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Side - Hero Section */}
      <div className="hidden lg:flex flex-col flex-1 relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 right-10 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-80 h-80 bg-success/15 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 flex flex-col h-full p-10 xl:p-14">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/40">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">پنل سوپر ادمین</h2>
              <p className="text-slate-400 text-base">مدیریت سیستم</p>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center py-10">
            <h1 className="text-4xl xl:text-5xl font-black text-white leading-tight mb-4">
              کنترل کامل
            </h1>
            <h2 className="text-3xl xl:text-4xl font-black text-success leading-tight mb-8">
              سیستم
            </h2>

            <p className="text-lg xl:text-xl text-slate-300 mb-12 max-w-md leading-relaxed">
              مدیریت سازمان‌ها، نقش‌ها، و تنظیمات سیستم از این داشبورد
            </p>

            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <Crown className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-white font-bold">مدیریت سازمان‌ها</p>
                  <p className="text-slate-400 text-sm">ایجاد و مدیریت سازمان‌های مختلف</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 bg-background">
        <div className="w-full max-w-sm">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center mb-8 pt-8">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center" style={{ boxShadow: 'var(--shadow-primary)' }}>
              <Crown className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>

          {/* Form Card */}
          <div className="bg-card border-2 border-border rounded-2xl p-6 md:p-8">
            <h2 className="text-xl md:text-2xl font-black text-foreground mb-2">خوش آمدید</h2>
            <p className="text-muted-foreground text-sm mb-6">ورود به پنل سوپر ادمین</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">ایمیل</label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="super@admin.com"
                    className="w-full h-11 pr-10 pl-4 rounded-lg border-2 border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">رمز عبور</label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pr-10 pl-4 rounded-lg border-2 border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-bold rounded-lg hover:shadow-lg hover:shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mt-6"
              >
                <LogIn className="w-4 h-4" />
                {loading ? 'در حال ورود...' : 'ورود'}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-4">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground font-medium">یا</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Back Button */}
            <button
              onClick={() => navigate('/super-admin/pin')}
              className="w-full flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-all py-2 rounded-lg text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              بازگشت
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;
