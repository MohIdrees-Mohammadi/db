import { useState, useEffect, useRef, useMemo, useCallback, KeyboardEvent } from "react";
import companyLogo from '@/assets/company-logo.png';
import brandMetax from '@/assets/brand-metax.png';
import brandAlbatur from '@/assets/brand-albatur.png';
import brandArkopa from '@/assets/brand-arkopa.png';
import brandMadwolf from '@/assets/brand-madwolf.png';
import { useSearchParams } from "react-router-dom";
import { useCustomers } from "@/hooks/useCustomers";
import { useProducts } from "@/hooks/useProducts";
import { useGuarantors } from "@/hooks/useGuarantors";
import { useSales, useAddSale, useDeleteSale, type SaleItem, type Sale } from "@/hooks/useSales";
import {
  useInstallmentPayments,
  useAddInstallmentPayment,
  useDeleteInstallmentPayment,
} from "@/hooks/useInstallmentPayments";
import { formatNumber, formatPersianDate } from "@/lib/formatters";
import { AfghanDatePicker } from "@/components/AfghanDatePicker";
import {
  Plus,
  Trash2,
  Loader2,
  ShoppingCart,
  FileText,
  Printer,
  CreditCard,
  Calendar,
  Eye,
  X,
  Edit2,
  Clock,
  Search,
  Filter,
  XCircle,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Wallet,
} from "lucide-react";
import { ProductCombobox } from "@/components/ProductCombobox";
import BarcodeScanner from "@/components/BarcodeScanner";
import { CustomerCombobox } from "@/components/CustomerCombobox";
import { GuarantorCombobox } from "@/components/GuarantorCombobox";
import { InvoicePrint, type InvoicePrintData, type ReturnedItemInfo, type InvoiceHeader } from "@/components/InvoicePrint";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
// Print handled via window.print() with CSS print media queries


const Sales = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { data: customers = [], isLoading: customersLoading } = useCustomers();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: guarantors = [] } = useGuarantors();
  const { data: sales = [] } = useSales();
  const addSaleMutation = useAddSale();
  const deleteSaleMutation = useDeleteSale();

  // Fetch org invoice header for print
  const { data: orgInvoiceHeader } = useQuery({
    queryKey: ['org-invoice-header', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data: profile } = await supabase.from('profiles').select('organization_id').eq('user_id', user.id).maybeSingle();
      if (!profile?.organization_id) return null;
      const { data: org } = await supabase.from('organizations').select('invoice_header').eq('id', profile.organization_id).maybeSingle();
      return (org?.invoice_header as InvoiceHeader) || null;
    },
    enabled: !!user?.id,
    staleTime: 300000,
  });

  const [activeTab, setActiveTab] = useState<"new" | "history">("new");

  // Sales history filter states
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "settled" | "pending" | "returned">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Check URL params for tab selection
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "history") {
      setActiveTab("history");
    }
  }, [searchParams]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [paymentType, setPaymentType] = useState<"cash" | "installment">("cash");
  const [selectedGuarantorId, setSelectedGuarantorId] = useState("");
  const [basket, setBasket] = useState<SaleItem[]>([]);

  // Installment payment fields
  const [initialPayment, setInitialPayment] = useState(0);

  // Payment detail modal state
  const [selectedSaleForPayments, setSelectedSaleForPayments] = useState<Sale | null>(null);
  const [newPaymentAmount, setNewPaymentAmount] = useState(0);
  const [newPaymentDueDate, setNewPaymentDueDate] = useState("");
  const [newPaymentNotes, setNewPaymentNotes] = useState("");

  const { data: salePayments = [] } = useInstallmentPayments(selectedSaleForPayments?.id);
  const addPaymentMutation = useAddInstallmentPayment();
  const deletePaymentMutation = useDeleteInstallmentPayment();

  const [inputMode, setInputMode] = useState<"manual" | "barcode">("manual");
  const [barcodeNotFound, setBarcodeNotFound] = useState<string | null>(null);

  const [currentItem, setCurrentItem] = useState({
    productId: "",
    quantity: "" as number | "",
    discount: "" as number | "",
  });

  // Invoice print state
  const [invoicePrintData, setInvoicePrintData] = useState<InvoicePrintData | null>(null);
  const [printingInvoiceId, setPrintingInvoiceId] = useState<string | null>(null);
  
  const invoicePrintRef = useRef<HTMLDivElement>(null);

  // Preload all logo images into browser cache, then render and print
  const handlePrintInvoice = useCallback((printData: InvoicePrintData) => {
    const logoSrcs = [companyLogo, brandMetax, brandAlbatur, brandArkopa, brandMadwolf];
    if (printData.header?.logo_url) logoSrcs.push(printData.header.logo_url);

    const preloadImages = (srcs: string[]): Promise<void[]> => {
      return Promise.all(
        srcs.map(
          (src) =>
            new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => resolve();
              img.onerror = () => resolve();
              img.src = src;
            })
        )
      );
    };

    // First preload all logos into browser cache, then render and print once
    preloadImages(logoSrcs).then(() => {
      setInvoicePrintData(printData);
      // Wait for React to render, then wait for all images in the print area to load
      const waitForRenderedImages = () => {
        const printEl = invoicePrintRef.current;
        if (!printEl) {
          setTimeout(() => window.print(), 600);
          return;
        }
        const imgs = Array.from(printEl.querySelectorAll('img'));
        if (imgs.length === 0) {
          setTimeout(() => window.print(), 400);
          return;
        }
        Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((resolve) => {
                if (img.complete && img.naturalWidth > 0) {
                  resolve();
                } else {
                  img.onload = () => resolve();
                  img.onerror = () => resolve();
                }
              })
          )
        ).then(() => {
          setTimeout(() => window.print(), 150);
        });
      };
      // Give React time to render the component
      setTimeout(waitForRenderedImages, 200);
    });
  }, []);

  // Refs for arrow key navigation
  const productInputRef = useRef<HTMLInputElement>(null);
  const quantityInputRef = useRef<HTMLInputElement>(null);
  const discountInputRef = useRef<HTMLInputElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);

  // Arrow key navigation handler
  const handleFieldKeyDown = (
    e: KeyboardEvent<HTMLInputElement | HTMLButtonElement>,
    currentField: "product" | "quantity" | "discount" | "button",
  ) => {
    const fields = ["product", "quantity", "discount", "button"] as const;
    const currentIndex = fields.indexOf(currentField);

    if (e.key === "ArrowLeft" || (e.key === "Tab" && !e.shiftKey)) {
      // Move to next field (RTL layout, so left = next)
      e.preventDefault();
      const nextIndex = currentIndex < fields.length - 1 ? currentIndex + 1 : 0;
      focusField(fields[nextIndex]);
    } else if (e.key === "ArrowRight" || (e.key === "Tab" && e.shiftKey)) {
      // Move to previous field
      e.preventDefault();
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : fields.length - 1;
      focusField(fields[prevIndex]);
    } else if (e.key === "Enter" && currentField === "button") {
      // Submit on Enter when button is focused
      handleAddToBasket();
    }
  };

  const focusField = (field: "product" | "quantity" | "discount" | "button") => {
    switch (field) {
      case "product":
        productInputRef.current?.focus();
        break;
      case "quantity":
        quantityInputRef.current?.focus();
        quantityInputRef.current?.select();
        break;
      case "discount":
        discountInputRef.current?.focus();
        discountInputRef.current?.select();
        break;
      case "button":
        addButtonRef.current?.focus();
        break;
    }
  };

  const getProductPrice = (productId: string) => {
    return products.find((p) => p.id === productId)?.sell_price || 0;
  };

  const getProductName = (productId: string) => {
    return products.find((p) => p.id === productId)?.name || "-";
  };

  const getCustomerName = (customerId: string | null) => {
    return customers.find((c) => c.id === customerId)?.name || "-";
  };

  const totalDiscount = basket.reduce((sum, item) => sum + item.discount * item.quantity, 0);
  const subtotal = basket.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const totalAmount = subtotal - totalDiscount;

  const handleAddToBasket = () => {
    const qty = Number(currentItem.quantity) || 0;
    const disc = Number(currentItem.discount) || 0;
    if (!currentItem.productId || qty <= 0) return;

    const price = Number(getProductPrice(currentItem.productId));
    setBasket([
      ...basket,
      {
        productId: currentItem.productId,
        quantity: qty,
        price,
        discount: disc,
      },
    ]);
    setCurrentItem({ productId: "", quantity: "", discount: "" });
  };

  const handleRemoveFromBasket = (index: number) => {
    setBasket(basket.filter((_, i) => i !== index));
  };

  const handleConfirmSale = async () => {
    if (basket.length === 0) return;
    if (paymentType === "installment" && (!selectedCustomerId || !selectedGuarantorId)) return;

    const today = new Date().toISOString().split("T")[0];
    const invoiceNumber = `INV-${String(sales.length + 1).padStart(5, "0")}`;

    // Get customer and guarantor details for print
    const customer = selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) : null;
    const guarantor = paymentType === "installment" ? guarantors.find((g) => g.id === selectedGuarantorId) : null;

    // Prepare print data before saving
    const printData: InvoicePrintData = {
      invoiceNumber,
      customerName: customer?.name || "مشتری نقدی",
      customerPhone: customer?.phone || undefined,
      date: today,
      items: basket.map((item) => ({
        name: getProductName(item.productId),
        quantity: item.quantity,
        unitPrice: item.price,
        discount: item.discount * item.quantity,
        total: item.quantity * item.price - item.discount * item.quantity,
      })),
      subtotal,
      totalDiscount,
      totalAmount,
      paymentType,
      guarantorName: guarantor?.name,
      paidAmount: paymentType === "installment" ? initialPayment : totalAmount,
      remainingAmount: paymentType === "installment" ? totalAmount - initialPayment : 0,
      header: orgInvoiceHeader || undefined,
    };

    // Calculate paid and remaining for installment sales
    const paidAmount = paymentType === "installment" ? initialPayment : totalAmount;
    const remainingAmount = paymentType === "installment" ? totalAmount - initialPayment : 0;

    const saleData = await addSaleMutation.mutateAsync({
      invoice_number: invoiceNumber,
      customer_id: selectedCustomerId || null,
      items: basket,
      total_amount: totalAmount,
      discount: totalDiscount,
      payment_type: paymentType,
      guarantor_id: paymentType === "installment" ? selectedGuarantorId : null,
      installment_months: null,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      date: today,
      status: "completed",
    });

    // Reset form
    setSelectedCustomerId("");
    setPaymentType("cash");
    setSelectedGuarantorId("");
    setBasket([]);
    setInitialPayment(0);
  };

  const handlePrintFromHistory = async (sale: Sale) => {
    setPrintingInvoiceId(sale.id);
    const customer = customers.find((c) => c.id === sale.customer_id);
    const guarantor = sale.guarantor_id ? guarantors.find((g) => g.id === sale.guarantor_id) : null;

    // Parse items from sale
    const saleItems = Array.isArray(sale.items) ? sale.items : [];
    const itemSubtotal = saleItems.reduce((sum, item) => sum + item.quantity * item.price, 0);
    const itemDiscount = saleItems.reduce((sum, item) => sum + (item.discount || 0) * (item.quantity || 1), 0);

    // Fetch returns for this sale
    let returnedItems: ReturnedItemInfo[] = [];
    let totalRefundAmount = 0;
    try {
      const { data: returns } = await supabase
        .from('returns')
        .select('*')
        .eq('sale_id', sale.id);
      
      if (returns && returns.length > 0) {
        totalRefundAmount = returns.reduce((sum, r) => sum + Number(r.refund_amount), 0);
        returnedItems = returns.flatMap((ret) => {
          const retItems = Array.isArray(ret.items) ? ret.items : [];
          return retItems.map((item: any) => ({
            name: getProductName(item.productId),
            quantity: item.quantity,
            refundAmount: Number(ret.refund_amount) / retItems.length,
            returnDate: ret.date,
          }));
        });
      }
    } catch (e) {
      console.error('Failed to fetch returns for invoice:', e);
    }

    const printData: InvoicePrintData = {
      invoiceNumber: sale.invoice_number,
      customerName: customer?.name || "-",
      customerPhone: customer?.phone || undefined,
      date: sale.date,
      items: saleItems.map((item) => ({
        name: getProductName(item.productId),
        quantity: item.quantity,
        unitPrice: item.price,
        discount: (item.discount || 0) * (item.quantity || 1),
        total: item.quantity * item.price - (item.discount || 0) * (item.quantity || 1),
      })),
      subtotal: itemSubtotal,
      totalDiscount: itemDiscount,
      totalAmount: Number(sale.total_amount),
      paymentType: sale.payment_type,
      guarantorName: guarantor?.name,
      paidAmount: Number(sale.paid_amount),
      remainingAmount: Number(sale.remaining_amount),
      returnedItems: returnedItems.length > 0 ? returnedItems : undefined,
      totalRefundAmount: totalRefundAmount > 0 ? totalRefundAmount : undefined,
      header: orgInvoiceHeader || undefined,
    };

    handlePrintInvoice(printData);
    // Clear loading after print dialog opens
    setTimeout(() => setPrintingInvoiceId(null), 2000);
  };

  const handleOpenInstallmentModal = (sale: Sale) => {
    // For older sales where remaining_amount might not have been saved correctly,
    // recalculate it based on total_amount and paid_amount
    const totalAmount = Number(sale.total_amount);
    const paidAmount = Number(sale.paid_amount);
    const calculatedRemaining = Math.max(0, totalAmount - paidAmount);

    setSelectedSaleForPayments({
      ...sale,
      remaining_amount: calculatedRemaining,
    });
  };

  // Filtered sales for history tab (descending by date then invoice)
  const filteredSales = useMemo(() => {
    return sales
      .filter((sale) => {
        if (invoiceSearch && !sale.invoice_number.toLowerCase().includes(invoiceSearch.toLowerCase())) return false;
        if (customerFilter) {
          const name = getCustomerName(sale.customer_id).toLowerCase();
          if (!name.includes(customerFilter.toLowerCase())) return false;
        }
        if (dateFrom && sale.date < dateFrom) return false;
        if (dateTo && sale.date > dateTo) return false;
        if (statusFilter !== "all") {
          const isReturned = sale.status === "returned" || sale.status === "partial-return";
          const isPending = Number(sale.remaining_amount) > 0;
          if (statusFilter === "settled" && (isPending || isReturned)) return false;
          if (statusFilter === "pending" && (!isPending || isReturned)) return false;
          if (statusFilter === "returned" && !isReturned) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.invoice_number.localeCompare(a.invoice_number);
      });
  }, [sales, invoiceSearch, customerFilter, dateFrom, dateTo, statusFilter, customers]);

  // Summary stats for history tab
  const salesStats = useMemo(() => {
    const total = filteredSales.length;
    const settled = filteredSales.filter(s => Number(s.remaining_amount) <= 0 && s.status !== "returned" && s.status !== "partial-return").length;
    const pending = filteredSales.filter(s => Number(s.remaining_amount) > 0 && s.status !== "returned" && s.status !== "partial-return").length;
    const totalRevenue = filteredSales.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const totalRemaining = filteredSales.reduce((sum, s) => sum + Number(s.remaining_amount), 0);
    return { total, settled, pending, totalRevenue, totalRemaining };
  }, [filteredSales]);

  const clearSalesFilters = () => {
    setInvoiceSearch("");
    setCustomerFilter("");
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
  };
  const hasActiveSalesFilters = invoiceSearch || customerFilter || statusFilter !== "all" || dateFrom || dateTo;

  if (customersLoading || productsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="page-title">میز فروشات</h1>
          <p className="page-subtitle">ثبت فروش و صدور فاکتور</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("new")}
            className={activeTab === "new" ? "tab-enterprise-active text-sm" : "tab-enterprise-inactive text-sm"}
          >
            <ShoppingCart size={16} />
            ثبت فروش جدید
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={activeTab === "history" ? "tab-enterprise-active text-sm" : "tab-enterprise-inactive text-sm"}
          >
            <FileText size={16} />
            تاریخچه معاملات
          </button>
        </div>
      </div>

      {activeTab === "new" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-5">
            {/* Customer & Payment Type */}
            <div className="glass-card p-5 lg:p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-primary-foreground text-sm font-black shadow-primary">
                  ۱
                </div>
                <h2 className="section-title text-foreground">انتخاب مشتری و کالاها</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="form-group">
                  <label className="form-label">
                    نام مشتری {paymentType === "installment" ? "*" : "(اختیاری)"}
                  </label>
                  <CustomerCombobox
                    customers={customers}
                    value={selectedCustomerId}
                    onChange={(customerId) => setSelectedCustomerId(customerId)}
                    placeholder="جستجوی مشتری..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">نوعیت تصفیه</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPaymentType("cash")}
                      className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${
                        paymentType === "cash"
                          ? "bg-foreground text-background shadow-md"
                          : "bg-muted text-muted-foreground border border-border hover:bg-muted/80"
                      }`}
                    >
                      نقدی
                    </button>
                    <button
                      onClick={() => setPaymentType("installment")}
                      className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${
                        paymentType === "installment"
                          ? "bg-foreground text-background shadow-md"
                          : "bg-muted text-muted-foreground border border-border hover:bg-muted/80"
                      }`}
                    >
                      قسط وار
                    </button>
                  </div>
                </div>
              </div>

              {paymentType === "installment" && (
                <div className="p-4 bg-warning/10 rounded-xl border-2 border-warning/25 animate-fade-in space-y-4">
                  <div>
                    <label className="form-label text-warning">انتخاب ضامن *</label>
                    <GuarantorCombobox
                      guarantors={guarantors}
                      value={selectedGuarantorId}
                      onChange={(id) => setSelectedGuarantorId(id)}
                      placeholder="-- جستجوی ضامن --"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="form-label text-warning flex items-center gap-2">
                        <CreditCard size={14} />
                        پیش پرداخت (AFN)
                      </label>
                      <input
                        type="number"
                        value={initialPayment}
                        onChange={(e) => setInitialPayment(Math.max(0, parseInt(e.target.value) || 0))}
                        className="input-enterprise"
                        placeholder="مبلغ دریافتی اولیه"
                        min={0}
                        max={totalAmount}
                      />
                    </div>
                    <div>
                      <label className="form-label text-muted-foreground">باقیمانده</label>
                      <div className="input-enterprise bg-muted/50 flex items-center justify-between">
                        <span className="text-destructive font-bold">
                          {formatNumber(Math.max(0, totalAmount - initialPayment))}
                        </span>
                        <span className="text-muted-foreground text-sm">AFN</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    💡 پرداخت‌های بعدی را می‌توانید از بخش تاریخچه معاملات ثبت کنید
                  </p>
                </div>
              )}
            </div>

            {/* Add Items */}
            <div className="glass-card p-5 lg:p-6">
              <h2 className="section-title text-foreground mb-4">افزودن کالا به فاکتور</h2>

              {/* Input Mode Toggle */}
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => { setInputMode("manual"); setBarcodeNotFound(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${
                    inputMode === "manual"
                      ? "bg-foreground text-background shadow-md"
                      : "bg-muted text-muted-foreground border border-border hover:bg-muted/80"
                  }`}
                >
                  ⌨️ ورود دستی
                </button>
                <button
                  onClick={() => { setInputMode("barcode"); setBarcodeNotFound(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${
                    inputMode === "barcode"
                      ? "bg-foreground text-background shadow-md"
                      : "bg-muted text-muted-foreground border border-border hover:bg-muted/80"
                  }`}
                >
                  📷 اسکن بارکد
                </button>
              </div>

              {/* Barcode Scanner — continuous multi-scan */}
              {inputMode === "barcode" && (
                <div className="mb-4 animate-fade-in">
                  <BarcodeScanner
                    onScan={(code) => {
                      const found = products.find(
                        (p) => p.sku === code || p.id === code || p.name === code
                      );
                      if (found) {
                        const price = Number(found.sell_price) || 0;
                        // Check if product already in basket, increment qty
                        const existingIndex = basket.findIndex(b => b.productId === found.id);
                        if (existingIndex >= 0) {
                          const updated = [...basket];
                          updated[existingIndex] = {
                            ...updated[existingIndex],
                            quantity: updated[existingIndex].quantity + 1,
                          };
                          setBasket(updated);
                        } else {
                          setBasket(prev => [...prev, {
                            productId: found.id,
                            quantity: 1,
                            price,
                            discount: 0,
                          }]);
                        }
                        setBarcodeNotFound(null);
                        return { found: true, productName: found.name };
                      } else {
                        setBarcodeNotFound(code);
                        return { found: false };
                      }
                    }}
                    onClose={() => {
                      setInputMode("manual");
                      setBarcodeNotFound(null);
                    }}
                  />
                </div>
              )}

              {/* Manual Entry */}
              {inputMode === "manual" && (
                <p className="text-xs text-muted-foreground mb-4">
                  💡 از کلیدهای جهت‌نما (→ ←) یا Tab برای حرکت بین فیلدها استفاده کنید
                </p>
              )}

              {/* Show selected product sell price */}
              {currentItem.productId && (
                <div className="mb-4 p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <ShoppingCart size={14} className="text-primary" />
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground">قیمت فروش فی واحد</span>
                      <p className="font-black text-primary tabular-nums text-lg">
                        {formatNumber(getProductPrice(currentItem.productId))} <span className="text-xs font-normal text-muted-foreground">AFN</span>
                      </p>
                    </div>
                  </div>
                  {Number(currentItem.quantity) > 0 && (
                    <div className="text-left">
                      <span className="text-xs text-muted-foreground">مجموع ({formatNumber(Number(currentItem.quantity))} عدد)</span>
                      <p className="font-bold tabular-nums text-foreground">
                        {formatNumber(getProductPrice(currentItem.productId) * Number(currentItem.quantity))} <span className="text-xs font-normal text-muted-foreground">AFN</span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-4">
                <div className="form-group">
                  <label className="form-label">انتخاب جنس</label>
                  <ProductCombobox
                    products={products}
                    value={currentItem.productId}
                    onChange={(productId) => setCurrentItem({ ...currentItem, productId })}
                    onKeyDown={(e) => handleFieldKeyDown(e, "product")}
                    inputRef={productInputRef}
                    placeholder="-- جستجو و انتخاب جنس --"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">تعداد</label>
                  <input
                    ref={quantityInputRef}
                    type="number"
                    value={currentItem.quantity}
                    onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value === "" ? "" : (parseInt(e.target.value) || 0) })}
                    onKeyDown={(e) => handleFieldKeyDown(e, "quantity")}
                    className="input-enterprise"
                    placeholder="1"
                    min={1}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">تخفیف فی واحد (AFN)</label>
                  <input
                    ref={discountInputRef}
                    type="number"
                    value={currentItem.discount}
                    onChange={(e) => setCurrentItem({ ...currentItem, discount: e.target.value === "" ? "" : (parseInt(e.target.value) || 0) })}
                    onKeyDown={(e) => handleFieldKeyDown(e, "discount")}
                    className="input-enterprise"
                    placeholder="0"
                  />
                </div>
                <div>
                  <button
                    ref={addButtonRef}
                    onClick={handleAddToBasket}
                    onKeyDown={(e) => handleFieldKeyDown(e, "button")}
                    className="btn-enterprise-success w-full"
                  >
                    <Plus size={18} />
                    افزودن
                  </button>
                </div>
              </div>
            </div>

            {/* Basket Table */}
            <div className="glass-card overflow-hidden">
              <table className="table-enterprise">
                <thead>
                  <tr>
                    <th>شرح کالا</th>
                    <th>قیمت فی واحد</th>
                    <th>تعداد</th>
                    <th>تخفیف فی واحد</th>
                    <th>مجموع تخفیف</th>
                    <th>جمع مبلغ</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {basket.map((item, index) => {
                    const itemTotalDiscount = item.discount * item.quantity;
                    const itemTotal = item.quantity * item.price - itemTotalDiscount;
                    return (
                      <tr key={index} className="animate-fade-in">
                        <td className="font-bold">{getProductName(item.productId)}</td>
                        <td className="tabular-nums text-muted-foreground">{formatNumber(item.price)} AFN</td>
                        <td className="tabular-nums">{formatNumber(item.quantity)}</td>
                        <td className="tabular-nums text-warning">{formatNumber(item.discount)} AFN</td>
                        <td className="tabular-nums text-destructive">{formatNumber(itemTotalDiscount)} AFN</td>
                        <td className="font-black text-primary tabular-nums">
                          {formatNumber(itemTotal)} AFN
                        </td>
                        <td>
                          <button
                            onClick={() => handleRemoveFromBasket(index)}
                            className="btn-enterprise-ghost p-2 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {basket.length === 0 && (
                    <tr>
                      <td colSpan={7} className="empty-state py-8">
                        <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
                        لیست خالی است.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-1">
            <div className="glass-card-dark p-5 lg:p-6 sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="section-title">فاکتور نهایی</h2>
                <span className={paymentType === "cash" ? "badge-success" : "badge-warning"}>
                  {paymentType === "cash" ? "نقد" : "قسط"}
                </span>
              </div>

              <div className="space-y-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-sidebar-foreground/70 text-sm">مجموع اقلام:</span>
                  <span className="font-bold tabular-nums">{formatNumber(subtotal)} AFN</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sidebar-foreground/70 text-sm">مجموع تخفیفات:</span>
                  <span className="text-destructive font-bold tabular-nums">{formatNumber(totalDiscount)} AFN</span>
                </div>
                <hr className="border-sidebar-border" />
                <div className="flex justify-between items-center">
                  <span className="text-sidebar-foreground/70 text-sm">مجموع کل:</span>
                  <span className="kpi-value text-success">{formatNumber(totalAmount)}</span>
                </div>
                <span className="text-xs text-sidebar-foreground/50 block text-left">AFN</span>
              </div>

              <button
                onClick={handleConfirmSale}
                disabled={
                  basket.length === 0 ||
                  (paymentType === "installment" && (!selectedCustomerId || !selectedGuarantorId)) ||
                  addSaleMutation.isPending
                }
                className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-black flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-primary"
              >
                {addSaleMutation.isPending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    در حال ثبت...
                  </>
                ) : (
                  <>
                    <Printer size={18} />
                    تایید و چاپ فاکتور
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Sales History */
        <div className="space-y-4">
          {/* خلاصه آمار فروشات */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Receipt size={20} className="text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">مجموع فاکتورها</span>
                <span className="text-2xl font-black text-foreground leading-tight">{formatNumber(salesStats.total)}</span>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
                <CheckCircle2 size={20} className="text-success" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">تسویه شده</span>
                <span className="text-2xl font-black text-success leading-tight">{formatNumber(salesStats.settled)}</span>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-warning/10 flex items-center justify-center shrink-0">
                <AlertCircle size={20} className="text-warning" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">باقیمانده‌دار</span>
                <span className="text-2xl font-black text-warning leading-tight">{formatNumber(salesStats.pending)}</span>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
                <Wallet size={20} className="text-destructive" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">مجموع باقیمانده</span>
                <span className="text-xl font-black text-destructive leading-tight">{formatNumber(salesStats.totalRemaining)} <span className="text-xs font-normal">AFN</span></span>
              </div>
            </div>
          </div>

        {/* Filter Bar */}
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter size={16} className="text-primary" />
              <h3 className="font-bold text-sm">فیلتر و جستجو</h3>
              {hasActiveSalesFilters && (
                <button onClick={clearSalesFilters} className="mr-auto flex items-center gap-1 text-xs text-destructive hover:underline">
                  <XCircle size={14} />
                  پاک کردن فیلترها
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="relative">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="input-enterprise pr-9 text-sm"
                  placeholder="شماره فاکتور..."
                />
              </div>
              <div className="relative">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={customerFilter}
                  onChange={(e) => setCustomerFilter(e.target.value)}
                  className="input-enterprise pr-9 text-sm"
                  placeholder="نام مشتری..."
                />
              </div>
              <div>
                <AfghanDatePicker value={dateFrom} onChange={setDateFrom} placeholder="از تاریخ" />
              </div>
              <div>
                <AfghanDatePicker value={dateTo} onChange={setDateTo} placeholder="تا تاریخ" />
              </div>
              <div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="input-enterprise text-sm">
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="settled">تسویه شده</option>
                  <option value="pending">در انتظار پرداخت</option>
                  <option value="returned">مرجوع</option>
                </select>
              </div>
            </div>
            {hasActiveSalesFilters && (
              <p className="text-xs text-muted-foreground mt-2">{filteredSales.length} از {sales.length} نتیجه</p>
            )}
          </div>

          <div className="glass-card overflow-hidden">
            <table className="table-enterprise">
              <thead>
                <tr>
                  <th>شماره فاکتور</th>
                  <th>مشتری</th>
                  <th>مبلغ کل</th>
                  <th>پرداخت شده</th>
                  <th>باقیمانده</th>
                  <th>نوع پرداخت</th>
                  <th>تاریخ</th>
                  <th>وضعیت</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map((sale, index) => (
                  <tr key={sale.id} className="animate-fade-in" style={{ animationDelay: `${index * 30}ms` }}>
                    <td className="font-mono font-bold text-primary">{sale.invoice_number}</td>
                    <td className="font-bold">{getCustomerName(sale.customer_id)}</td>
                    <td className="font-black tabular-nums">{formatNumber(Number(sale.total_amount))} AFN</td>
                    <td className="tabular-nums text-success font-bold">{formatNumber(Number(sale.paid_amount))} AFN</td>
                    <td className={`tabular-nums font-bold ${Number(sale.remaining_amount) > 0 ? "text-destructive" : "text-success"}`}>
                      {formatNumber(Number(sale.remaining_amount))} AFN
                    </td>
                    <td>
                      <span className={sale.payment_type === "cash" ? "badge-success" : "badge-warning"}>
                        {sale.payment_type === "cash" ? "نقدی" : "قسطی"}
                      </span>
                    </td>
                    <td className="tabular-nums text-muted-foreground">{formatPersianDate(sale.date)}</td>
                    <td>
                      {sale.status === "returned" ? (
                        <span className="badge-enterprise bg-destructive/10 text-destructive border border-destructive/20">مرجوع</span>
                      ) : sale.status === "partial-return" ? (
                        <span className="badge-enterprise bg-warning/10 text-warning border border-warning/20">مرجوع جزئی</span>
                      ) : Number(sale.remaining_amount) > 0 ? (
                        <span className="badge-enterprise bg-warning/10 text-warning border border-warning/20">در انتظار پرداخت</span>
                      ) : (
                        <span className="badge-enterprise bg-success/10 text-success border border-success/20">تسویه شده</span>
                      )}
                    </td>
                    <td className="flex gap-1">
                      <button
                        onClick={() => handlePrintFromHistory(sale)}
                        disabled={printingInvoiceId === sale.id}
                        className="btn-enterprise-ghost p-2 text-primary hover:bg-primary/10 disabled:opacity-50"
                        title="چاپ فاکتور"
                      >
                        {printingInvoiceId === sale.id ? <Loader2 size={16} className="animate-spin" /> : <Printer size={16} />}
                      </button>
                      {sale.payment_type === "installment" && (
                        <button onClick={() => handleOpenInstallmentModal(sale)} className="btn-enterprise-ghost p-2 text-warning hover:bg-warning/10" title="مدیریت اقساط">
                          <CreditCard size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm('آیا مطمئن هستید که می‌خواهید این فاکتور را حذف کنید؟')) {
                            deleteSaleMutation.mutate(sale.id);
                          }
                        }}
                        disabled={deleteSaleMutation.isPending}
                        className="btn-enterprise-ghost p-2 text-destructive/60 hover:text-destructive hover:bg-destructive/10"
                        title="حذف فاکتور"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredSales.length === 0 && (
                  <tr>
                    <td colSpan={9} className="empty-state">
                      <FileText size={40} className="mx-auto mb-3 opacity-30" />
                      {hasActiveSalesFilters ? "هیچ نتیجه‌ای یافت نشد." : "هیچ فروشی ثبت نشده است."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Details Modal */}
      {selectedSaleForPayments && (() => {
        const totalAmt = Number(selectedSaleForPayments.total_amount);
        const paidAmt = Number(selectedSaleForPayments.paid_amount);
        const remainingAmt = Number(selectedSaleForPayments.remaining_amount);
        const progressPct = totalAmt > 0 ? Math.min(100, Math.round((paidAmt / totalAmt) * 100)) : 0;
        const isFullyPaid = remainingAmt <= 0;

        return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => { setSelectedSaleForPayments(null); setNewPaymentAmount(0); setNewPaymentDueDate(""); setNewPaymentNotes(""); }}>
          <div className="glass-card w-full max-w-xl max-h-[92vh] flex flex-col animate-fade-in shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-warning/20 to-warning/5 flex items-center justify-center">
                  <CreditCard size={18} className="text-warning" />
                </div>
                <div>
                  <h2 className="font-bold text-base">مدیریت اقساط</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedSaleForPayments.invoice_number} • {getCustomerName(selectedSaleForPayments.customer_id)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedSaleForPayments(null); setNewPaymentAmount(0); setNewPaymentDueDate(""); setNewPaymentNotes(""); }}
                className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto flex-1">
              {/* Payment Summary with Progress */}
              <div className="px-6 py-5">
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/40">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">مبلغ کل</p>
                    <p className="font-black text-lg tabular-nums leading-none">{formatNumber(totalAmt)}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">AFN</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-success/8 border border-success/15">
                    <p className="text-[10px] uppercase tracking-wider text-success font-semibold mb-1">پرداخت شده</p>
                    <p className="font-black text-lg tabular-nums text-success leading-none">{formatNumber(paidAmt)}</p>
                    <p className="text-[10px] text-success/60 mt-0.5">AFN</p>
                  </div>
                  <div className={`text-center p-3 rounded-xl border ${isFullyPaid ? 'bg-success/8 border-success/15' : 'bg-destructive/8 border-destructive/15'}`}>
                    <p className={`text-[10px] uppercase tracking-wider font-semibold mb-1 ${isFullyPaid ? 'text-success' : 'text-destructive'}`}>باقیمانده</p>
                    <p className={`font-black text-lg tabular-nums leading-none ${isFullyPaid ? 'text-success' : 'text-destructive'}`}>{formatNumber(remainingAmt)}</p>
                    <p className={`text-[10px] mt-0.5 ${isFullyPaid ? 'text-success/60' : 'text-destructive/60'}`}>AFN</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground font-medium">پیشرفت پرداخت</span>
                    <span className={`font-bold tabular-nums ${isFullyPaid ? 'text-success' : 'text-primary'}`}>{progressPct}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${isFullyPaid ? 'bg-gradient-to-r from-success to-emerald-400' : 'bg-gradient-to-r from-primary to-primary/70'}`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-border/40" />

              {/* Add New Payment or Fully Paid State */}
              {!isFullyPaid ? (
                <div className="px-6 py-5">
                  <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center">
                      <Plus size={12} className="text-primary" />
                    </div>
                    ثبت پرداخت جدید
                  </h3>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                        <CreditCard size={12} className="text-primary" />
                        مبلغ (AFN) *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={newPaymentAmount || ""}
                          onChange={(e) => {
                            const value = parseInt(e.target.value) || 0;
                            setNewPaymentAmount(Math.min(Math.max(0, value), remainingAmt));
                          }}
                          className="input-enterprise text-base font-bold"
                          placeholder="0"
                          min={0}
                          max={remainingAmt}
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">AFN</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground">
                          حداکثر: <span className="font-bold text-foreground">{formatNumber(remainingAmt)}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setNewPaymentAmount(remainingAmt)}
                          className="text-primary hover:underline font-semibold"
                        >
                          تسویه کامل
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                        <Calendar size={12} className="text-warning" />
                        تاریخ قسط بعدی
                      </label>
                      <input
                        type="date"
                        value={newPaymentDueDate}
                        onChange={(e) => setNewPaymentDueDate(e.target.value)}
                        className="input-enterprise"
                      />
                      <p className="text-[10px] text-muted-foreground">اختیاری</p>
                    </div>
                  </div>
                  <div className="space-y-1.5 mb-4">
                    <label className="text-xs font-semibold text-muted-foreground">توضیحات</label>
                    <input
                      type="text"
                      value={newPaymentNotes}
                      onChange={(e) => setNewPaymentNotes(e.target.value)}
                      className="input-enterprise text-sm"
                      placeholder="مثال: پرداخت قسط دوم..."
                    />
                  </div>
                  <button
                    onClick={async () => {
                      if (newPaymentAmount <= 0 || newPaymentAmount > remainingAmt) return;
                      await addPaymentMutation.mutateAsync({
                        sale_id: selectedSaleForPayments.id,
                        amount: newPaymentAmount,
                        payment_date: new Date().toISOString().split("T")[0],
                        due_date: newPaymentDueDate || null,
                        notes: newPaymentNotes || null,
                      });
                      setSelectedSaleForPayments({
                        ...selectedSaleForPayments,
                        paid_amount: paidAmt + newPaymentAmount,
                        remaining_amount: Math.max(0, remainingAmt - newPaymentAmount),
                      });
                      setNewPaymentAmount(0);
                      setNewPaymentDueDate("");
                      setNewPaymentNotes("");
                    }}
                    disabled={newPaymentAmount <= 0 || newPaymentAmount > remainingAmt || addPaymentMutation.isPending}
                    className="btn-enterprise-success w-full py-3 text-sm font-bold shadow-lg shadow-success/20 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {addPaymentMutation.isPending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Plus size={16} />
                        ثبت پرداخت
                        {newPaymentAmount > 0 && (
                          <span className="mr-1.5 bg-white/20 px-2 py-0.5 rounded-full text-xs">{formatNumber(newPaymentAmount)} AFN</span>
                        )}
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="px-6 py-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-success/15 flex items-center justify-center mx-auto mb-3">
                    <svg className="w-7 h-7 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="font-bold text-success text-base mb-0.5">تسویه کامل شد! 🎉</p>
                  <p className="text-xs text-success/70">تمام اقساط با موفقیت پرداخت شده</p>
                </div>
              )}

              {/* Divider */}
              <div className="border-t border-border/40" />

              {/* Payment History Timeline */}
              <div className="px-6 py-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                      <Calendar size={11} />
                    </div>
                    تاریخچه پرداخت‌ها
                  </h3>
                  {salePayments.length > 0 && (
                    <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">{salePayments.length} پرداخت</span>
                  )}
                </div>

                {salePayments.length > 0 ? (
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute right-[19px] top-0 bottom-0 w-px bg-border/60" />
                    <div className="space-y-2">
                      {salePayments.map((payment, index) => (
                        <div
                          key={payment.id}
                          className="relative flex items-start gap-3 group animate-fade-in"
                          style={{ animationDelay: `${index * 40}ms` }}
                        >
                          {/* Timeline dot */}
                          <div className="relative z-10 w-[38px] flex-shrink-0 flex justify-center pt-3">
                            <div className="w-6 h-6 rounded-full bg-success/15 border-2 border-success/40 flex items-center justify-center text-[10px] font-bold text-success">
                              {index + 1}
                            </div>
                          </div>
                          {/* Card */}
                          <div className="flex-1 p-3 rounded-xl bg-muted/30 border border-border/40 group-hover:border-primary/25 group-hover:bg-muted/50 transition-all">
                            <div className="flex items-center justify-between">
                              <p className="font-black text-success tabular-nums">
                                {formatNumber(Number(payment.amount))} <span className="text-[10px] font-medium text-success/60">AFN</span>
                              </p>
                              <button
                                onClick={() => deletePaymentMutation.mutate({ paymentId: payment.id, saleId: selectedSaleForPayments.id, amount: Number(payment.amount) })}
                                className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg hover:bg-destructive/10 flex items-center justify-center text-destructive transition-all"
                                disabled={deletePaymentMutation.isPending}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[10px] text-muted-foreground">
                              <span className="flex items-center gap-1"><Calendar size={9} /> {payment.payment_date}</span>
                              {payment.due_date && <span className="flex items-center gap-1 text-warning"><Clock size={9} /> قسط بعدی: {payment.due_date}</span>}
                            </div>
                            {payment.notes && (
                              <p className="text-[10px] text-muted-foreground mt-1.5 bg-muted/60 px-2 py-1 rounded-md inline-block">{payment.notes}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <CreditCard size={28} className="mx-auto mb-2 opacity-20" />
                    <p className="text-xs">هنوز پرداختی ثبت نشده</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Hidden print component */}
      {invoicePrintData && <InvoicePrint ref={invoicePrintRef} data={invoicePrintData} />}
    </div>
  );
};

export default Sales;
