import { useState } from 'react';
import { toast } from 'sonner';
import { useCategories, useAddCategory, useDeleteCategory } from '@/hooks/useCategories';
import { useWarehouses } from '@/hooks/useWarehouses';
import { useProducts } from '@/hooks/useProducts';
import { useCategoryCustomFields, useAddCategoryCustomFields } from '@/hooks/useCategoryCustomFields';
import { formatNumber } from '@/lib/formatters';
import { Plus, FolderOpen, Loader2, X, Tag, Package, ArrowRight, Warehouse, Layers, ShoppingBag, Settings2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface CustomFieldInput {
  id: string;
  field_name: string;
  field_type: 'NUMBER' | 'TEXT';
}

const Categories = () => {
  const { data: categories = [], isLoading } = useCategories();
  const { data: warehouses = [] } = useWarehouses();
  const { data: products = [] } = useProducts();
  const { data: allCustomFields = [] } = useCategoryCustomFields();
  const addCategoryMutation = useAddCategory();
  const deleteCategoryMutation = useDeleteCategory();
  const addCustomFieldsMutation = useAddCategoryCustomFields();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState({
    name: '',
    default_warehouse_id: null as string | null,
    custom_field: null as string | null,
    custom_field_type: null as 'NUMBER' | 'TEXT' | null,
  });
  
  const [customFields, setCustomFields] = useState<CustomFieldInput[]>([]);

  const addCustomField = () => {
    setCustomFields([
      ...customFields,
      { id: crypto.randomUUID(), field_name: '', field_type: 'TEXT' }
    ]);
  };

  const removeCustomField = (id: string) => {
    setCustomFields(customFields.filter(f => f.id !== id));
  };

  const updateCustomField = (id: string, updates: Partial<CustomFieldInput>) => {
    setCustomFields(customFields.map(f => 
      f.id === id ? { ...f, ...updates } : f
    ));
  };

  const handleAddCategory = async () => {
    if (!newCategory.name || !newCategory.default_warehouse_id) return;
    
    try {
      const category = await addCategoryMutation.mutateAsync(newCategory);
      
      const validFields = customFields.filter(f => f.field_name.trim());
      if (validFields.length > 0 && category?.id) {
        await addCustomFieldsMutation.mutateAsync(
          validFields.map(f => ({
            category_id: category.id,
            field_name: f.field_name,
            field_type: f.field_type,
          }))
        );
      }
      
      setNewCategory({
        name: '',
        default_warehouse_id: null,
        custom_field: null,
        custom_field_type: null,
      });
      setCustomFields([]);
      setIsAddOpen(false);
    } catch (error) {
      // Error handled in mutation
    }
  };

  const getWarehouseName = (warehouseId: string | null) => {
    return warehouses.find(w => w.id === warehouseId)?.name || '-';
  };

  const getCategoryCustomFields = (categoryId: string) => {
    return allCustomFields.filter(f => f.category_id === categoryId);
  };

  const getCategoryProducts = (categoryId: string) => {
    return products.filter(p => p.category_id === categoryId);
  };

  const selectedCategory = categories.find(c => c.id === selectedCategoryId);
  const selectedCategoryProducts = selectedCategoryId ? getCategoryProducts(selectedCategoryId) : [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="page-title">دسته‌بندی‌ها</h1>
          <p className="page-subtitle">تعریف گروه‌های کالا و گدام‌های هدف برای مسیریابی خودکار</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <button className="btn-enterprise-success w-full sm:w-auto">
              <Plus size={18} />
              ایجاد دسته جدید
            </button>
          </DialogTrigger>
          <DialogContent className="glass-card border-0 max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-lg sm:text-xl font-bold">ایجاد دسته‌بندی جدید</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 mt-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">نام دسته‌بندی</Label>
                <Input
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  placeholder="مثال: تلویزیون و نمایشگر"
                  className="h-11"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-sm font-semibold">گدام هدف پیش‌فرض</Label>
                <Select
                  value={newCategory.default_warehouse_id || ''}
                  onValueChange={(value) => setNewCategory({ ...newCategory, default_warehouse_id: value || null })}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="انتخاب کنید..." />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.map(warehouse => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>{warehouse.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  کالاهای این دسته به صورت خودکار به این انبار اضافه می‌شوند
                </p>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">فیلدهای اختصاصی (اختیاری)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addCustomField}
                    className="h-8 text-xs gap-1"
                  >
                    <Plus size={14} />
                    افزودن فیلد
                  </Button>
                </div>
                
                {customFields.length === 0 ? (
                  <div className="border border-dashed border-border rounded-lg p-4 text-center">
                    <Tag className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">هیچ فیلد اختصاصی اضافه نشده است</p>
                    <p className="text-xs text-muted-foreground mt-1">برای افزودن فیلد، روی دکمه "افزودن فیلد" کلیک کنید</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customFields.map((field, index) => (
                      <div 
                        key={field.id} 
                        className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg border border-border"
                      >
                        <div className="flex-1 space-y-2">
                          <span className="text-xs font-medium text-muted-foreground bg-background px-2 py-0.5 rounded">
                            فیلد {index + 1}
                          </span>
                          <Input
                            value={field.field_name}
                            onChange={(e) => updateCustomField(field.id, { field_name: e.target.value })}
                            placeholder="نام فیلد (مثال: سایز صفحه)"
                            className="h-10"
                          />
                          <Select
                            value={field.field_type}
                            onValueChange={(value: 'NUMBER' | 'TEXT') => updateCustomField(field.id, { field_type: value })}
                          >
                            <SelectTrigger className="h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="TEXT">متنی</SelectItem>
                              <SelectItem value="NUMBER">عددی</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeCustomField(field.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 mt-6"
                        >
                          <X size={16} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <Button 
                onClick={handleAddCategory} 
                className="w-full h-12 text-base font-semibold"
                disabled={addCategoryMutation.isPending || !newCategory.name || !newCategory.default_warehouse_id}
              >
                {addCategoryMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                    در حال ذخیره...
                  </>
                ) : (
                  'ذخیره دسته‌بندی'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:gap-4">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Layers size={20} className="text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">کل دسته‌ها</span>
            <span className="text-2xl font-black text-foreground leading-tight">{categories.length} <span className="text-xs font-normal text-muted-foreground">دسته</span></span>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
            <ShoppingBag size={20} className="text-success" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">کل محصولات</span>
            <span className="text-2xl font-black text-primary leading-tight">{products.length} <span className="text-xs font-normal text-muted-foreground">قلم</span></span>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4 col-span-2 sm:col-span-1">
          <div className="w-11 h-11 rounded-xl bg-accent/50 flex items-center justify-center shrink-0">
            <Settings2 size={20} className="text-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">فیلدهای اختصاصی</span>
            <span className="text-2xl font-black text-foreground leading-tight">{allCustomFields.length} <span className="text-xs font-normal text-muted-foreground">فیلد</span></span>
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
        {categories.map((category) => {
          const categoryFields = getCategoryCustomFields(category.id);
          const categoryProductCount = getCategoryProducts(category.id).length;
          return (
            <div 
              key={category.id} 
              className="glass-card p-5 lg:p-6 hover:scale-[1.02] transition-all duration-200 cursor-pointer group"
              onClick={() => setSelectedCategoryId(category.id)}
            >
                <div className="flex items-start justify-between mb-5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center border border-primary/10">
                  <FolderOpen size={22} className="text-primary" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground bg-muted/80 px-2.5 py-1 rounded-lg">
                    {categoryProductCount} محصول
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (categoryProductCount > 0) {
                        toast.error('ابتدا محصولات این دسته‌بندی را حذف کنید');
                        return;
                      }
                      if (confirm('آیا مطمئن هستید که می‌خواهید این دسته‌بندی را حذف کنید؟')) {
                        deleteCategoryMutation.mutate(category.id);
                      }
                    }}
                    className="p-1.5 rounded-lg text-destructive/60 hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
                    title="حذف دسته‌بندی"
                  >
                    <Trash2 size={14} />
                  </button>
                  <ArrowRight size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </div>
              <h3 className="text-lg font-black text-foreground mb-3 leading-snug">{category.name}</h3>
              
              {categoryFields.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {categoryFields.map(field => (
                    <span key={field.id} className="badge-primary text-[10px]">
                      <Tag size={10} />
                      {field.field_name}
                    </span>
                  ))}
                </div>
              ) : category.custom_field ? (
                <p className="text-sm text-primary mb-4 flex items-center gap-1.5">
                  <Tag size={12} />
                  {category.custom_field}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mb-4">بدون فیلد اختصاصی</p>
              )}
              
              <div className="pt-3 border-t border-border/60 flex items-center gap-2">
                <Warehouse size={14} className="text-muted-foreground shrink-0" />
                <span className="text-xs text-muted-foreground">گدام:</span>
                <span className="text-xs font-semibold text-foreground">
                  {getWarehouseName(category.default_warehouse_id)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {categories.length === 0 && (
        <div className="glass-card p-12 text-center">
          <FolderOpen size={48} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-lg text-muted-foreground">هیچ دسته‌بندی ایجاد نشده است</p>
          <p className="text-sm text-muted-foreground mt-1">برای شروع، یک دسته‌بندی جدید ایجاد کنید</p>
        </div>
      )}

      {/* Category Products Dialog */}
      <Dialog open={!!selectedCategoryId} onOpenChange={(open) => !open && setSelectedCategoryId(null)}>
        <DialogContent className="glass-card border-0 max-w-3xl mx-4 max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="text-lg sm:text-xl font-bold flex items-center gap-3">
              <div className="icon-container icon-container-primary w-10 h-10">
                <FolderOpen size={20} />
              </div>
              محصولات دسته «{selectedCategory?.name}»
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto mt-4">
            {selectedCategoryProducts.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Package size={48} className="mx-auto mb-4 opacity-40" />
                <p className="font-semibold text-base">هیچ محصولی در این دسته وجود ندارد</p>
                <p className="text-sm mt-1">محصولات را از بخش انبار به این دسته اضافه کنید</p>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Table Header */}
                <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2.5 bg-muted/50 rounded-xl text-xs font-bold text-muted-foreground">
                  <span className="col-span-4">نام محصول</span>
                  <span className="col-span-2 text-center">کد (SKU)</span>
                  <span className="col-span-2 text-center">موجودی</span>
                  <span className="col-span-2 text-center">قیمت خرید</span>
                  <span className="col-span-2 text-center">قیمت فروش</span>
                </div>
                {selectedCategoryProducts.map((product) => (
                  <div 
                    key={product.id} 
                    className="glass-card p-4 sm:grid sm:grid-cols-12 sm:gap-3 sm:items-center hover:bg-muted/20 transition-colors"
                  >
                    {/* Mobile layout */}
                    <div className="sm:hidden space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">{product.name}</span>
                        <span className={`badge-enterprise text-[10px] ${product.quantity > 0 ? 'badge-success' : 'badge-danger'}`}>
                          {product.quantity > 0 ? `${formatNumber(product.quantity)} ${product.unit}` : 'ناموجود'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>SKU: {product.sku}</span>
                        <span>فروش: {formatNumber(product.sell_price)} AFN</span>
                      </div>
                    </div>
                    {/* Desktop layout */}
                    <div className="hidden sm:flex col-span-4 items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                        <Package size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{product.name}</p>
                        <p className="text-[10px] text-muted-foreground">{product.unit}</p>
                      </div>
                    </div>
                    <div className="hidden sm:block col-span-2 text-center font-mono text-xs text-muted-foreground">
                      {product.sku}
                    </div>
                    <div className="hidden sm:block col-span-2 text-center">
                      <span className={`font-bold text-sm ${product.quantity > 0 ? 'text-success' : 'text-destructive'}`}>
                        {formatNumber(product.quantity)}
                      </span>
                    </div>
                    <div className="hidden sm:block col-span-2 text-center font-semibold text-sm tabular-nums">
                      {formatNumber(product.cost_price)} <span className="text-[10px] text-muted-foreground">AFN</span>
                    </div>
                    <div className="hidden sm:block col-span-2 text-center font-bold text-sm text-primary tabular-nums">
                      {formatNumber(product.sell_price)} <span className="text-[10px] text-muted-foreground">AFN</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Categories;
