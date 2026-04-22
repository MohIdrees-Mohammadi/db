import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Building2, Mail, Lock, User, ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const OrgSignup = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Create organization
      const { data: orgData, error: orgError } = await supabase
        .from('organizations')
        .insert({
          name: orgName,
          subscription_plan: 'restricted',
          max_users: 1,
          is_active: true,
        })
        .select()
        .single();

      if (orgError) throw orgError;

      // 2. Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: adminEmail,
        password: adminPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Failed to create user');

      // 3. Create profile linked to organization
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          user_id: authData.user.id,
          display_name: adminName,
          organization_id: orgData.id,
          is_active: true,
        });

      if (profileError) throw profileError;

      // 4. Assign admin role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: authData.user.id,
          role: 'admin',
        });

      if (roleError) throw roleError;

      toast.success('سازمان و حساب ادمین با موفقیت ایجاد شد');
      navigate('/login');
    } catch (error: any) {
      console.error('Signup error:', error);
      toast.error(error.message || 'خطا در ثبت نام');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4" dir="rtl">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/30">
              <Building2 className="w-6 h-6 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-foreground mb-2">سازمان جدید</h1>
          <p className="text-muted-foreground">ثبت نام سازمان و ادمین</p>
        </div>

        {/* Form Card */}
        <div className="relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-success/20 to-primary/20 rounded-[2rem] blur-xl opacity-50" />
          
          <div className="relative bg-card/80 backdrop-blur-xl rounded-[1.75rem] border border-border/50 p-8 shadow-2xl shadow-primary/5">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Organization Name */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" />
                  نام سازمان
                </label>
                <input
                  type="text"
                  placeholder="نام کسب و کار"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full h-14 px-5 rounded-xl bg-muted/50 border-2 border-transparent 
                    focus:border-primary focus:bg-background transition-all duration-300
                    text-right placeholder:text-muted-foreground/50 text-foreground font-medium
                    outline-none"
                  required
                />
              </div>

              {/* Admin Name */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  نام ادمین
                </label>
                <input
                  type="text"
                  placeholder="نام و نام خانوادگی"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full h-14 px-5 rounded-xl bg-muted/50 border-2 border-transparent 
                    focus:border-primary focus:bg-background transition-all duration-300
                    text-right placeholder:text-muted-foreground/50 text-foreground font-medium
                    outline-none"
                  required
                />
              </div>

              {/* Admin Email */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary" />
                  ایمیل ادمین
                </label>
                <input
                  type="email"
                  placeholder="admin@example.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full h-14 px-5 rounded-xl bg-muted/50 border-2 border-transparent 
                    focus:border-primary focus:bg-background transition-all duration-300
                    text-left placeholder:text-muted-foreground/50 text-foreground font-medium
                    outline-none"
                  dir="ltr"
                  required
                />
              </div>

              {/* Admin Password */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  رمز عبور
                </label>
                <input
                  type="password"
                  placeholder="حداقل ۶ کاراکتر"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full h-14 px-5 rounded-xl bg-muted/50 border-2 border-transparent 
                    focus:border-primary focus:bg-background transition-all duration-300
                    text-left placeholder:text-muted-foreground/50 text-foreground font-medium
                    outline-none"
                  dir="ltr"
                  required
                  minLength={6}
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 rounded-xl bg-gradient-to-r from-primary to-indigo-600 
                  text-white font-bold text-lg shadow-lg shadow-primary/30
                  hover:shadow-xl hover:shadow-primary/40 hover:scale-[1.02]
                  active:scale-[0.98] transition-all duration-300
                  disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100
                  flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    در حال ایجاد...
                  </>
                ) : (
                  <>
                    ایجاد سازمان و ادمین
                    <ArrowLeft className="w-5 h-5" />
                  </>
                )}
              </button>

              {/* Back Link */}
              <div className="text-center">
                <p className="text-muted-foreground text-sm">
                  قبلاً حساب دارید؟{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="text-primary hover:text-primary/80 font-bold transition-colors"
                  >
                    وارد شوید
                  </button>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrgSignup;
