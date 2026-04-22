import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Lock, Layers, X } from 'lucide-react';

const SuperAdminPINGate = () => {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('super_admin_config')
        .select('pin_code')
        .single();

      if (error) throw error;

      if (pin === data.pin_code) {
        // Store PIN verification in session (not localStorage for security)
        sessionStorage.setItem('super_admin_pin_verified', 'true');
        toast.success('PIN صحیح است');
        navigate('/super-admin/login');
      } else {
        toast.error('PIN نادرست است');
      }
    } catch (error) {
      toast.error('خطا در تایید PIN');
    } finally {
      setLoading(false);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-success/5 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-card border-2 border-border rounded-3xl p-8 shadow-2xl">
          {/* Header */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center mb-4" style={{ boxShadow: 'var(--shadow-primary)' }}>
              <Lock className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-black text-foreground">دسترسی سوپر ادمین</h1>
            <p className="text-muted-foreground text-sm mt-2">لطفا PIN خود را وارد کنید</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-foreground mb-2">PIN کد</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full h-12 px-4 rounded-xl border-2 border-border bg-background text-center text-2xl font-bold tracking-widest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading || pin.length !== 6}
              className="w-full h-12 bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-bold rounded-xl hover:shadow-lg hover:shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? 'در حال بررسی...' : 'تایید PIN'}
            </button>
          </form>

          {/* Info Box */}
          <div className="mt-6 p-4 bg-warning/10 border border-warning/30 rounded-xl">
            <p className="text-xs text-warning font-medium">⚠️ این صفحه فقط برای سوپر ادمین است</p>
          </div>
        </div>

        {/* Back Link */}
        <button
          onClick={() => navigate('/landing')}
          className="mt-6 mx-auto flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
        >
          <X size={16} />
          بازگشت
        </button>
      </div>
    </div>
  );
};

export default SuperAdminPINGate;
