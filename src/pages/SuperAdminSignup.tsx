import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { UserPlus, Mail, Lock, Crown } from 'lucide-react';

const SuperAdminSignup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error('رمز عبور مطابقت ندارد');
      return;
    }

    if (password.length < 6) {
      toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد');
      return;
    }

    setLoading(true);

    try {
      // Sign up the user
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });

      if (error) {
        toast.error('خطا در ثبت نام', { description: error.message });
        setLoading(false);
        return;
      }

      if (data.user) {
        // Wait for profile trigger to complete
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Use edge function to assign super_admin role (bypasses RLS)
        const { data: session } = await supabase.auth.getSession();
        const { data: result, error: fnError } = await supabase.functions.invoke('setup-super-admin', {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
          },
        });

        if (fnError) {
          toast.error('خطا در تنظیم نقش سوپر ادمین', { description: fnError.message });
          setLoading(false);
          return;
        }

        if (result?.error) {
          toast.error('خطا', { description: result.error });
          setLoading(false);
          return;
        }

        toast.success('حساب سوپر ادمین ایجاد شد!');
        navigate('/super-admin/pin');
      }
    } catch (error) {
      toast.error('خطا در ثبت نام');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-success/5 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="bg-card border-2 border-border rounded-3xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center mb-4" style={{ boxShadow: 'var(--shadow-primary)' }}>
              <Crown className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-black text-foreground">ثبت نام سوپر ادمین</h1>
            <p className="text-muted-foreground text-sm mt-2">ایجاد حساب سوپر ادمین سیستم</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-foreground mb-2">ایمیل</label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="super@admin.com"
                  className="w-full h-12 pr-10 pl-4 rounded-xl border-2 border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-foreground mb-2">رمز عبور</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pr-10 pl-4 rounded-xl border-2 border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-foreground mb-2">تأیید رمز عبور</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pr-10 pl-4 rounded-xl border-2 border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-bold rounded-xl hover:shadow-lg hover:shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mt-6"
            >
              <UserPlus className="w-5 h-5" />
              {loading ? 'در حال ثبت نام...' : 'ثبت نام سوپر ادمین'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-warning/10 border border-warning/30 rounded-xl">
            <p className="text-xs text-warning font-medium">⚠️ فقط یک سوپر ادمین در سیستم قابل ثبت است</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminSignup;
