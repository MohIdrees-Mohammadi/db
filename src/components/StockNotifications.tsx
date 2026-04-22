import { useState, useRef, useEffect } from 'react';
import { Bell, Package, AlertTriangle, X, ExternalLink } from 'lucide-react';
import { useProducts } from '@/hooks/useProducts';
import { Link } from 'react-router-dom';

interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  min_stock_threshold: number;
  isOutOfStock: boolean;
}

const StockNotifications = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { data: products = [] } = useProducts();

  // Find products that are out of stock or below threshold
  const lowStockProducts: LowStockProduct[] = products
    .filter((product: any) => product.quantity <= (product.min_stock_threshold || 5))
    .map((product: any) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      quantity: product.quantity,
      min_stock_threshold: product.min_stock_threshold || 5,
      isOutOfStock: product.quantity === 0,
    }))
    .sort((a, b) => a.quantity - b.quantity);

  const outOfStockCount = lowStockProducts.filter(p => p.isOutOfStock).length;
  const lowStockCount = lowStockProducts.filter(p => !p.isOutOfStock).length;
  const totalAlerts = lowStockProducts.length;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2.5 rounded-xl bg-muted hover:bg-muted/80 transition-all hover:scale-105 relative group"
      >
        <Bell size={18} className="text-muted-foreground group-hover:text-foreground transition-colors" />
        {totalAlerts > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 flex items-center justify-center bg-destructive text-destructive-foreground text-xs font-bold rounded-full border-2 border-card px-1">
            {totalAlerts > 99 ? '99+' : totalAlerts}
          </span>
        )}
      </button>

      {/* Dropdown - responsive positioning */}
      {isOpen && (
        <div className="fixed inset-x-2 top-16 sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 w-auto sm:w-96 bg-card border border-border rounded-2xl shadow-2xl z-[60] overflow-hidden animate-fade-in max-h-[calc(100vh-5rem)] sm:max-h-[80vh] flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 bg-muted/50 border-b border-border flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-warning" />
              <h3 className="font-bold text-foreground">هشدار موجودی</h3>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              <X size={16} className="text-muted-foreground" />
            </button>
          </div>

          {/* Stats */}
          <div className="p-3 border-b border-border grid grid-cols-2 gap-2 flex-shrink-0">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-destructive/10">
              <div className="w-8 h-8 rounded-lg bg-destructive/20 flex items-center justify-center">
                <Package size={16} className="text-destructive" />
              </div>
              <div>
                <p className="text-lg font-black text-destructive">{outOfStockCount}</p>
                <p className="text-xs text-muted-foreground">تمام شده</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-xl bg-warning/10">
              <div className="w-8 h-8 rounded-lg bg-warning/20 flex items-center justify-center">
                <AlertTriangle size={16} className="text-warning" />
              </div>
              <div>
                <p className="text-lg font-black text-warning">{lowStockCount}</p>
                <p className="text-xs text-muted-foreground">کم موجود</p>
              </div>
            </div>
          </div>

          {/* Products List */}
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {lowStockProducts.length === 0 ? (
              <div className="p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
                  <Package size={24} className="text-success" />
                </div>
                <p className="font-bold text-foreground">همه چیز خوب است!</p>
                <p className="text-sm text-muted-foreground mt-1">هیچ محصولی کم موجود نیست</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {lowStockProducts.map((product) => (
                  <li key={product.id} className="p-3 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        product.isOutOfStock 
                          ? 'bg-destructive/10 text-destructive' 
                          : 'bg-warning/10 text-warning'
                      }`}>
                        <Package size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-foreground text-sm truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">کد: {product.sku}</p>
                      </div>
                      <div className="text-left flex-shrink-0">
                        <span className={`inline-flex items-center px-2 py-1 rounded-lg text-xs font-bold ${
                          product.isOutOfStock 
                            ? 'bg-destructive/10 text-destructive' 
                            : 'bg-warning/10 text-warning'
                        }`}>
                          {product.isOutOfStock ? 'تمام شده' : `${product.quantity} عدد`}
                        </span>
                        <p className="text-xs text-muted-foreground mt-0.5 text-left">
                          حداقل: {product.min_stock_threshold}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Footer */}
          {lowStockProducts.length > 0 && (
            <div className="p-3 border-t border-border bg-muted/30 flex-shrink-0">
              <Link 
                to="/inventory" 
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-colors"
              >
                <span>مشاهده انبار</span>
                <ExternalLink size={14} />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StockNotifications;
