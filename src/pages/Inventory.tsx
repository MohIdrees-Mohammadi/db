import { useState } from 'react';
import { toast } from 'sonner';
import { useWarehouses, useAddWarehouse, useDeleteWarehouse } from '@/hooks/useWarehouses';
import { useProducts, useAddProduct, useUpdateProduct, useDeleteProduct, Product } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useUnits } from '@/hooks/useUnits';
import { useOrgLimits } from '@/hooks/useOrgLimits';
import { formatNumber } from '@/lib/formatters';
import { Search, Plus, Package, Loader2, Edit3, Boxes, TrendingUp, AlertTriangle, Warehouse, Hash, Tag, MapPin, Coins, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const Inventory = () => {
  const { data: warehouses = [], isLoading: warehousesLoading } = useWarehouses();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: categories = [] } = useCategories();
  const { data: units = [] } = useUnits();
  const addProductMutation = useAddProduct();
  const updateProductMutation = useUpdateProduct();
  const addWarehouseMutation = useAddWarehouse();
  const deleteWarehouseMutation = useDeleteWarehouse();
  const deleteProductMutation = useDeleteProduct();
  const { data: orgLimits } = useOrgLimits();

  const isProductLimitReached = orgLimits?.maxProducts != null && orgLimits.currentProducts >= orgLimits.maxProducts;
  const isWarehouseLimitReached = orgLimits?.maxWarehouses != null && orgLimits.currentWarehouses >= orgLimits.maxWarehouses;
  
  const [activeWarehouse, setActiveWarehouse] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAddWarehouseOpen, setIsAddWarehouseOpen] = useState(false);
  const [isEditProductOpen, setIsEditProductOpen] = useState(false);
  const [hasPricing, setHasPricing] = useState(false);

  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    category_id: '',
    quantity: 0,
    unit: 'عدد',
    cost_price: 0,
    sell_price: 0,
  });

  const [editProduct, setEditProduct] = useState<Product | null>(null);

  const [newWarehouse, setNewWarehouse] = useState({
    name: '',
    type: 'branch' as const,
  });

  const filteredProducts = products.filter(product => {
    const matchesWarehouse = !activeWarehouse || product.warehouse_id === activeWarehouse;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesWarehouse && matchesSearch;
  });

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.category_id) return;
    if (isProductLimitReached) {
      const { toast } = await import('sonner');
      toast.error(`سقف تعداد کالا (${orgLimits?.maxProducts}) پر شده است. برای افزایش با مدیریت تماس بگیرید.`);
      return;
    }
    const category = categories.find(c => c.id === newProduct.category_id);
    await addProductMutation.mutateAsync({
      ...newProduct,
      cost_price: hasPricing ? newProduct.cost_price : 0,
      sell_price: hasPricing ? newProduct.sell_price : 0,
      warehouse_id: category?.default_warehouse_id || warehouses[0]?.id || null,
      custom_field_value: null,
    });
    setNewProduct({
      name: '',
      sku: '',
      category_id: '',
      quantity: 0,
      unit: 'عدد',
      cost_price: 0,
      sell_price: 0,
    });
    setHasPricing(false);
    setIsAddProductOpen(false);
  };

  const handleEditProduct = async () => {
    if (!editProduct) return;
    await updateProductMutation.mutateAsync({
      id: editProduct.id,
      name: editProduct.name,
      sku: editProduct.sku,
      category_id: editProduct.category_id,
      quantity: editProduct.quantity,
      unit: editProduct.unit,
      cost_price: editProduct.cost_price,
      sell_price: editProduct.sell_price,
      warehouse_id: editProduct.warehouse_id,
      custom_field_value: editProduct.custom_field_value,
    });
    setEditProduct(null);
    setIsEditProductOpen(false);
  };

  const openEditDialog = (product: Product) => {
    setEditProduct({ ...product });
    setIsEditProductOpen(true);
  };

  const handleAddWarehouse = async () => {
    if (!newWarehouse.name) return;
    if (isWarehouseLimitReached) {
      const { toast } = await import('sonner');
      toast.error(`سقف تعداد انبار (${orgLimits?.maxWarehouses}) پر شده است. برای افزایش با مدیریت تماس بگیرید.`);
      return;
    }
    await addWarehouseMutation.mutateAsync(newWarehouse);
    setNewWarehouse({ name: '', type: 'branch' });
    setIsAddWarehouseOpen(false);
  };

  const getCategoryName = (categoryId: string | null) => {
    return categories.find(c => c.id === categoryId)?.name || '-';
  };

  const getWarehouseName = (warehouseId: string | null) => {
    return warehouses.find(w => w.id === warehouseId)?.name || '-';
  };

  const totalInventoryValue = products.reduce((s, p) => s + (p.sell_price * p.quantity), 0);
  const lowStockCount = products.filter(p => p.quantity < 5).length;

  if (warehousesLoading || productsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6 lg:space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="page-title">کنترل انبار و موجودی</h1>
          <p className="page-subtitle">مدیریت متمرکز کالاها در تمامی شعب و گدام‌ها</p>
        </div>
        <div className="flex gap-2 sm:gap-3 flex-wrap">
          <Dialog open={isAddWarehouseOpen} onOpenChange={setIsAddWarehouseOpen}>
            <DialogTrigger asChild>
              <button className="btn-enterprise-outline text-xs sm:text-sm flex-1 sm:flex-none" disabled={isWarehouseLimitReached}
                title={isWarehouseLimitReached ? `سقف انبار (${orgLimits?.maxWarehouses}) پر شده` : ''}>
                <Package size={16} className="sm:w-[18px] sm:h-[18px]" />
                <span>انبار جدید {isWarehouseLimitReached ? `(${orgLimits?.currentWarehouses}/${orgLimits?.maxWarehouses})` : ''}</span>
              </button>
            </DialogTrigger>
            <DialogContent className="glass-card border-0 max-w-[calc(100vw-2rem)] sm:max-w-md mx-auto p-0 overflow-hidden">
              <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Warehouse size={20} className="text-primary" />
                  </div>
                  <DialogTitle className="section-title text-base sm:text-lg">افزودن انبار جدید</DialogTitle>
                </div>
              </DialogHeader>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="form-group">
                  <label className="form-label">نام انبار</label>
                  <input
                    type="text"
                    value={newWarehouse.name}
                    onChange={(e) => setNewWarehouse({ ...newWarehouse, name: e.target.value })}
                    className="input-enterprise"
                    placeholder="مثال: انبار شعبه 2"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">نوع انبار</label>
                  <select
                    value={newWarehouse.type}
                    onChange={(e) => setNewWarehouse({ ...newWarehouse, type: e.target.value as any })}
                    className="input-enterprise"
                  >
                    <option value="central">انبار مرکزی</option>
                    <option value="branch">شعبه</option>
                    <option value="mobile">سیار</option>
                    <option value="storage">ذخیره</option>
                  </select>
                </div>
                <button 
                  onClick={handleAddWarehouse} 
                  className="btn-enterprise-primary w-full"
                  disabled={addWarehouseMutation.isPending}
                >
                  {addWarehouseMutation.isPending ? 'در حال ذخیره...' : 'ذخیره انبار'}
                </button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddProductOpen} onOpenChange={(open) => {
            setIsAddProductOpen(open);
            if (!open) setHasPricing(false);
          }}>
            <DialogTrigger asChild>
              <button className="btn-enterprise-success text-xs sm:text-sm flex-1 sm:flex-none" disabled={isProductLimitReached}
                title={isProductLimitReached ? `سقف کالا (${orgLimits?.maxProducts}) پر شده` : ''}>
                <Plus size={16} className="sm:w-[18px] sm:h-[18px]" />
                <span>کالای جدید {isProductLimitReached ? `(${orgLimits?.currentProducts}/${orgLimits?.maxProducts})` : ''}</span>
              </button>
            </DialogTrigger>
            <DialogContent className="glass-card border-0 max-w-[calc(100vw-2rem)] sm:max-w-lg mx-auto p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
              <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border/50 sticky top-0 bg-card z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                    <Plus size={20} className="text-success" />
                  </div>
                  <div>
                    <DialogTitle className="section-title text-base sm:text-lg">افزودن کالای جدید</DialogTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">اطلاعات محصول جدید را وارد کنید</p>
                  </div>
                </div>
              </DialogHeader>
              <div className="p-5 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 form-group">
                    <label className="form-label">نام کالا</label>
                    <input
                      type="text"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                      className="input-enterprise"
                      placeholder="iPhone 15 Pro Max"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">کد کالا (SKU)</label>
                    <input
                      type="text"
                      value={newProduct.sku}
                      onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                      className="input-enterprise"
                      placeholder="I15PM"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">دسته‌بندی</label>
                    <select
                      value={newProduct.category_id}
                      onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
                      className="input-enterprise"
                    >
                      <option value="">انتخاب کنید...</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">تعداد اولیه</label>
                    <input
                      type="number"
                      value={newProduct.quantity}
                      onChange={(e) => setNewProduct({ ...newProduct, quantity: parseInt(e.target.value) || 0 })}
                      className="input-enterprise"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">واحد</label>
                    <select
                      value={newProduct.unit}
                      onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                      className="input-enterprise"
                    >
                      {units.length > 0 ? units.map(u => (
                        <option key={u.id} value={u.name}>{u.name}</option>
                      )) : (
                        <>
                          <option value="عدد">عدد</option>
                          <option value="کارتن">کارتن</option>
                          <option value="کیلو">کیلو</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* Pricing Toggle */}
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-3 cursor-pointer select-none p-3.5 rounded-xl border border-border/60 hover:border-primary/30 hover:bg-primary/[0.02] transition-all duration-200">
                      <input
                        type="checkbox"
                        checked={hasPricing}
                        onChange={(e) => setHasPricing(e.target.checked)}
                        className="w-4 h-4 rounded accent-primary"
                      />
                      <div>
                        <span className="text-sm font-semibold text-foreground">آیا این کالا را خریداری کرده‌اید؟</span>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          در صورت خرید، قیمت خرید و فروش را وارد کنید. در غیر اینصورت، قیمت‌ها بعداً از بخش خریدها بروزرسانی می‌شوند.
                        </p>
                      </div>
                    </label>
                  </div>

                  {hasPricing && (
                    <>
                      <div className="form-group">
                        <label className="form-label">قیمت خرید</label>
                        <input
                          type="number"
                          value={newProduct.cost_price}
                          onChange={(e) => setNewProduct({ ...newProduct, cost_price: parseInt(e.target.value) || 0 })}
                          className="input-enterprise"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">قیمت فروش</label>
                        <input
                          type="number"
                          value={newProduct.sell_price}
                          onChange={(e) => setNewProduct({ ...newProduct, sell_price: parseInt(e.target.value) || 0 })}
                          className="input-enterprise"
                        />
                      </div>
                    </>
                  )}

                  <div className="sm:col-span-2 pt-1">
                    <button 
                      onClick={handleAddProduct} 
                      className="btn-enterprise-primary w-full"
                      disabled={addProductMutation.isPending}
                    >
                      {addProductMutation.isPending ? 'در حال ذخیره...' : 'ذخیره کالا'}
                    </button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Product Dialog */}
      <Dialog open={isEditProductOpen} onOpenChange={setIsEditProductOpen}>
        <DialogContent className="glass-card border-0 max-w-[calc(100vw-2rem)] sm:max-w-lg mx-auto p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
          <DialogHeader className="p-5 sm:p-6 pb-0 sticky top-0 bg-card z-10">
            <div className="flex flex-col items-center text-center pb-5 border-b border-border/50">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center mb-3 border border-primary/10">
                <Edit3 size={24} className="text-primary" />
              </div>
              <DialogTitle className="text-lg font-bold text-foreground">ویرایش کالا</DialogTitle>
              <p className="text-xs text-muted-foreground mt-1">مشخصات محصول را ویرایش کنید</p>
            </div>
          </DialogHeader>
          {editProduct && (
            <div className="p-5 sm:p-6 pt-4 sm:pt-5 space-y-5">
              {/* Product Name */}
              <div className="form-group">
                <label className="form-label flex items-center gap-1.5">
                  <Package size={13} className="text-muted-foreground/60" />
                  نام کالا
                </label>
                <input
                  type="text"
                  value={editProduct.name}
                  onChange={(e) => setEditProduct({ ...editProduct, name: e.target.value })}
                  className="input-enterprise text-center font-semibold"
                />
              </div>

              {/* SKU & Category Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <Hash size={13} className="text-muted-foreground/60" />
                    کد کالا (SKU)
                  </label>
                  <input
                    type="text"
                    value={editProduct.sku}
                    onChange={(e) => setEditProduct({ ...editProduct, sku: e.target.value })}
                    className="input-enterprise"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <Tag size={13} className="text-muted-foreground/60" />
                    دسته‌بندی
                  </label>
                  <select
                    value={editProduct.category_id || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, category_id: e.target.value || null })}
                    className="input-enterprise bg-card"
                  >
                    <option value="">انتخاب کنید...</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quantity & Unit Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <Boxes size={13} className="text-muted-foreground/60" />
                    تعداد
                  </label>
                  <input
                    type="number"
                    value={editProduct.quantity}
                    onChange={(e) => setEditProduct({ ...editProduct, quantity: parseInt(e.target.value) || 0 })}
                    className="input-enterprise"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">واحد</label>
                  <select
                    value={editProduct.unit}
                    onChange={(e) => setEditProduct({ ...editProduct, unit: e.target.value })}
                    className="input-enterprise bg-card"
                  >
                    {units.length > 0 ? units.map(u => (
                      <option key={u.id} value={u.name}>{u.name}</option>
                    )) : (
                      <>
                        <option value="عدد">عدد</option>
                        <option value="کارتن">کارتن</option>
                        <option value="کیلو">کیلو</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Separator */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border/50" />
                <span className="text-[11px] text-muted-foreground/60 font-medium">قیمت‌گذاری</span>
                <div className="flex-1 h-px bg-border/50" />
              </div>

              {/* Prices Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <Coins size={13} className="text-muted-foreground/60" />
                    قیمت خرید
                  </label>
                  <input
                    type="number"
                    value={editProduct.cost_price}
                    onChange={(e) => setEditProduct({ ...editProduct, cost_price: parseInt(e.target.value) || 0 })}
                    className="input-enterprise"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <Coins size={13} className="text-muted-foreground/60" />
                    قیمت فروش
                  </label>
                  <input
                    type="number"
                    value={editProduct.sell_price}
                    onChange={(e) => setEditProduct({ ...editProduct, sell_price: parseInt(e.target.value) || 0 })}
                    className="input-enterprise"
                  />
                </div>
              </div>

              {/* Warehouse */}
              <div className="form-group">
                <label className="form-label flex items-center gap-1.5">
                  <MapPin size={13} className="text-muted-foreground/60" />
                  انبار
                </label>
                <select
                  value={editProduct.warehouse_id || ''}
                  onChange={(e) => setEditProduct({ ...editProduct, warehouse_id: e.target.value || null })}
                  className="input-enterprise bg-card"
                >
                  <option value="">انتخاب کنید...</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              {/* Submit */}
              <button 
                onClick={handleEditProduct} 
                className="btn-enterprise-primary w-full mt-2"
                disabled={updateProductMutation.isPending}
              >
                {updateProductMutation.isPending ? 'در حال بروزرسانی...' : 'بروزرسانی کالا'}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Products */}
        <div className="glass-card p-4 sm:p-5 group hover:shadow-[var(--shadow-md)] transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-l from-primary/60 to-primary/20 rounded-t-[inherit]" />
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
              <Boxes size={20} className="sm:w-[22px] sm:h-[22px] text-primary" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium">کل محصولات</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-foreground leading-none tabular-nums">{products.length}</span>
                <span className="text-[10px] sm:text-xs text-muted-foreground">قلم</span>
              </div>
            </div>
          </div>
        </div>

        {/* Warehouses */}
        <div className="glass-card p-4 sm:p-5 group hover:shadow-[var(--shadow-md)] transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-l from-success/60 to-success/20 rounded-t-[inherit]" />
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-success/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
              <Warehouse size={20} className="sm:w-[22px] sm:h-[22px] text-success" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium">انبارها</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-success leading-none tabular-nums">{warehouses.length}</span>
                <span className="text-[10px] sm:text-xs text-muted-foreground">انبار</span>
              </div>
            </div>
          </div>
        </div>

        {/* Inventory Value */}
        <div className="glass-card p-4 sm:p-5 group hover:shadow-[var(--shadow-md)] transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-l from-warning/60 to-warning/20 rounded-t-[inherit]" />
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-warning/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
              <TrendingUp size={20} className="sm:w-[22px] sm:h-[22px] text-warning" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium">ارزش کل موجودی</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg sm:text-2xl font-black text-foreground leading-none tabular-nums">{formatNumber(totalInventoryValue)}</span>
                <span className="text-[10px] sm:text-xs text-muted-foreground">AFN</span>
              </div>
            </div>
          </div>
        </div>

        {/* Low Stock */}
        <div className={`glass-card p-4 sm:p-5 group hover:shadow-[var(--shadow-md)] transition-all duration-300 relative overflow-hidden ${lowStockCount > 0 ? 'ring-1 ring-destructive/20' : ''}`}>
          <div className={`absolute top-0 left-0 w-full h-1 rounded-t-[inherit] ${lowStockCount > 0 ? 'bg-gradient-to-l from-destructive/60 to-destructive/20' : 'bg-gradient-to-l from-muted-foreground/30 to-muted-foreground/10'}`} />
          <div className="flex items-center gap-3 sm:gap-4">
            <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300 ${lowStockCount > 0 ? 'bg-destructive/10' : 'bg-muted/50'}`}>
              <AlertTriangle size={20} className={`sm:w-[22px] sm:h-[22px] ${lowStockCount > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium">کمبود موجودی</span>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-2xl sm:text-3xl font-black leading-none tabular-nums ${lowStockCount > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>{lowStockCount}</span>
                <span className="text-[10px] sm:text-xs text-muted-foreground">قلم</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Warehouse Tabs & Search */}
      <div className="glass-card p-4 sm:p-5 space-y-4">
        {/* Warehouse Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin -mx-4 sm:-mx-5 px-4 sm:px-5">
          <button
            onClick={() => setActiveWarehouse(null)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-all duration-200 ${
              activeWarehouse === null
                ? 'bg-primary text-primary-foreground shadow-[var(--shadow-primary)]'
                : 'bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <Boxes size={14} className="sm:w-4 sm:h-4" />
            <span>همه انبارها</span>
            <span className={`mr-0.5 tabular-nums text-[11px] px-1.5 py-0.5 rounded-md ${
              activeWarehouse === null ? 'bg-primary-foreground/20' : 'bg-foreground/5'
            }`}>
              {products.length}
            </span>
          </button>
          {warehouses.map((warehouse) => {
            const count = products.filter(p => p.warehouse_id === warehouse.id).length;
            const isActive = activeWarehouse === warehouse.id;
            return (
              <button
                key={warehouse.id}
                onClick={() => setActiveWarehouse(warehouse.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-all duration-200 group/wh ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-[var(--shadow-primary)]'
                    : 'bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                <Package size={14} className="sm:w-4 sm:h-4" />
                <span className="truncate max-w-[100px]">{warehouse.name}</span>
                <span className={`mr-0.5 tabular-nums text-[11px] px-1.5 py-0.5 rounded-md ${
                  isActive ? 'bg-primary-foreground/20' : 'bg-foreground/5'
                }`}>
                  {count}
                </span>
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (count > 0) {
                      toast.error('ابتدا محصولات این انبار را حذف یا منتقل کنید');
                      return;
                    }
                    if (confirm('آیا مطمئن هستید که می‌خواهید این انبار را حذف کنید؟')) {
                      deleteWarehouseMutation.mutate(warehouse.id);
                      if (isActive) setActiveWarehouse(null);
                    }
                  }}
                  className="p-0.5 rounded hover:bg-destructive/20 transition-colors opacity-0 group-hover/wh:opacity-100"
                >
                  <Trash2 size={12} className="text-destructive/60 hover:text-destructive" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={16} className="sm:w-[18px] sm:h-[18px] absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجوی نام یا کد کالا..."
            className="input-enterprise pr-10 sm:pr-12 text-sm"
          />
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="block sm:hidden space-y-3">
        {filteredProducts.map((product, index) => (
          <div
            key={product.id}
            className="glass-card p-4 active:scale-[0.98] transition-transform duration-150 cursor-pointer animate-fade-in"
            style={{ animationDelay: `${index * 40}ms` }}
            onClick={() => openEditDialog(product)}
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary font-black text-sm border border-primary/10 flex-shrink-0">
                {product.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground text-sm truncate">{product.name}</p>
                <p className="text-[10px] text-muted-foreground font-mono mt-0.5">کد: {product.sku}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-semibold">
                    <Tag size={10} />
                    {getCategoryName(product.category_id)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary text-muted-foreground text-[10px] font-medium">
                    <MapPin size={10} />
                    {getWarehouseName(product.warehouse_id)}
                  </span>
                </div>
              </div>
              <div className="text-left flex-shrink-0 flex flex-col items-end gap-1.5">
                <span className={`font-black tabular-nums text-sm ${product.quantity < 5 ? 'text-destructive' : 'text-success'}`}>
                  {product.quantity} <span className="text-[10px] font-medium text-muted-foreground">{product.unit}</span>
                </span>
                {Number(product.sell_price) > 0 ? (
                  <span className="text-xs font-semibold text-foreground tabular-nums">
                    {formatNumber(Number(product.sell_price))} <span className="text-[10px] text-muted-foreground">AFN</span>
                  </span>
                ) : (
                  <span className="text-[10px] text-muted-foreground italic">بدون قیمت</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden sm:block glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-enterprise min-w-[700px]">
            <thead>
              <tr>
                <th className="w-[30%]">
                  <div className="flex items-center gap-1.5"><Hash size={13} className="text-muted-foreground/50" /> مشخصات کالا</div>
                </th>
                <th>
                  <div className="flex items-center gap-1.5"><Tag size={13} className="text-muted-foreground/50" /> دسته‌بندی</div>
                </th>
                <th>
                  <div className="flex items-center gap-1.5"><MapPin size={13} className="text-muted-foreground/50" /> انبار</div>
                </th>
                <th>
                  <div className="flex items-center gap-1.5"><Boxes size={13} className="text-muted-foreground/50" /> موجودی</div>
                </th>
                <th>
                  <div className="flex items-center gap-1.5"><Coins size={13} className="text-muted-foreground/50" /> قیمت فروش</div>
                </th>
                <th className="w-[90px]">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product, index) => (
                <tr 
                  key={product.id} 
                  className="animate-fade-in group/row hover:bg-primary/[0.02] transition-colors duration-150"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center text-primary font-black text-sm border border-primary/10 flex-shrink-0">
                        {product.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground text-sm truncate">{product.name}</p>
                        <p className="text-[11px] text-muted-foreground/70 font-mono">کد: {product.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/8 text-primary text-xs font-semibold">
                      {getCategoryName(product.category_id)}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Package size={14} className="text-muted-foreground/40" />
                      <span className="truncate max-w-[120px]">{getWarehouseName(product.warehouse_id)}</span>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className={`font-black tabular-nums text-base ${product.quantity < 5 ? 'text-destructive' : 'text-success'}`}>
                        {product.quantity}
                      </span>
                      <span className="text-muted-foreground text-xs">{product.unit}</span>
                    </div>
                  </td>
                  <td>
                    {Number(product.sell_price) > 0 ? (
                      <div className="flex items-baseline gap-1">
                        <span className="font-bold text-foreground tabular-nums">{formatNumber(Number(product.sell_price))}</span>
                        <span className="text-[11px] text-muted-foreground">AFN</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground/60 italic">بدون قیمت</span>
                    )}
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button 
                        className="p-2 rounded-lg text-muted-foreground/50 hover:text-primary hover:bg-primary/10 transition-all duration-200 opacity-0 group-hover/row:opacity-100"
                        onClick={() => openEditDialog(product)}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button 
                        className="p-2 rounded-lg text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10 transition-all duration-200 opacity-0 group-hover/row:opacity-100"
                        onClick={() => {
                          if (confirm('آیا مطمئن هستید که می‌خواهید این محصول را حذف کنید؟')) {
                            deleteProductMutation.mutate(product.id);
                          }
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredProducts.length === 0 && (
          <div className="py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Package size={28} className="text-muted-foreground/30" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">هیچ کالایی یافت نشد</p>
            <p className="text-xs text-muted-foreground/60 mt-1">کالای جدید اضافه کنید یا فیلتر خود را تغییر دهید</p>
          </div>
        )}
      </div>

      {/* Mobile Empty State */}
      {filteredProducts.length === 0 && (
        <div className="block sm:hidden py-12 text-center glass-card">
          <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-3">
            <Package size={24} className="text-muted-foreground/30" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">هیچ کالایی یافت نشد</p>
          <p className="text-xs text-muted-foreground/60 mt-1">کالای جدید اضافه کنید</p>
        </div>
      )}
    </div>
  );
};

export default Inventory;
