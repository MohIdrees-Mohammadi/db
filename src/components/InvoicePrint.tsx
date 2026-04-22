import { forwardRef } from 'react';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import companyLogo from '@/assets/company-logo.png';
import brandMetax from '@/assets/brand-metax.png';
import brandAlbatur from '@/assets/brand-albatur.png';
import brandArkopa from '@/assets/brand-arkopa.png';
import brandMadwolf from '@/assets/brand-madwolf.png';

export interface ReturnedItemInfo {
  name: string;
  quantity: number;
  refundAmount: number;
  returnDate: string;
}

export interface InvoiceHeader {
  company_name?: string;
  company_name_en?: string;
  slogan?: string;
  slogan_en?: string;
  phones?: string[];
  email?: string;
  address?: string;
  logo_url?: string;
}

export interface InvoicePrintData {
  invoiceNumber: string;
  customerName: string;
  customerPhone?: string;
  date: string;
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    total: number;
  }[];
  subtotal: number;
  totalDiscount: number;
  totalAmount: number;
  paymentType: 'cash' | 'installment';
  guarantorName?: string;
  paidAmount?: number;
  remainingAmount?: number;
  returnedItems?: ReturnedItemInfo[];
  totalRefundAmount?: number;
  header?: InvoiceHeader;
}

interface InvoicePrintProps {
  data: InvoicePrintData;
}

export const InvoicePrint = forwardRef<HTMLDivElement, InvoicePrintProps>(
  ({ data }, ref) => {
    const hasReturns = data.returnedItems && data.returnedItems.length > 0;
    const MIN_TABLE_ROWS = hasReturns ? 8 : 15;
    const h = data.header;
    const hasCustomHeader = h && (h.company_name || h.logo_url);

    return (
      <div
        ref={ref}
        className="hidden print:block text-black max-w-[210mm] mx-auto"
        dir="rtl"
        style={{ fontFamily: 'Vazirmatn, Arial, sans-serif', fontSize: '11px', padding: '15mm 10mm 8mm 10mm', background: 'transparent', height: '281mm', position: 'relative', overflow: 'hidden' }}
      >
        {/* Print page settings */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            @page { size: A4; margin: 0; }
            body { margin: 0; }
            .print\\:block { page-break-after: avoid; page-break-inside: avoid; overflow: hidden; height: 297mm; }
          }
        `}} />

        {/* Main Content - grows to push footer down */}
        <div style={{ flex: '1 1 auto' }}>
        {/* Dynamic Header */}
        <div className="mb-4">
          <div className="flex items-center justify-between gap-3">
            {/* Logo */}
            <div className="flex-shrink-0">
              <img 
                src={hasCustomHeader && h?.logo_url ? h.logo_url : companyLogo} 
                alt="Logo" 
                className="w-16 h-auto"
              />
            </div>
            
            {/* Company Info - Center */}
            <div className="flex-1 text-center">
              <h1 className="text-2xl font-black tracking-tight" style={{ color: '#1e3a5f' }}>
                {hasCustomHeader ? h!.company_name : 'صفی الله نیازی گروپ'}
              </h1>
              <p className="text-sm font-bold" style={{ color: '#2563eb', letterSpacing: '0.05em' }}>
                {hasCustomHeader ? (h!.company_name_en || '') : 'Safi Ullah Niazi Group'}
              </p>
              {(hasCustomHeader ? h!.slogan : true) && (
                <div className="mt-1.5 flex items-center justify-center gap-1.5">
                  <span className="inline-block w-12 h-[1px]" style={{ background: '#cbd5e1' }}></span>
                  <span className="text-[10px] font-medium" style={{ color: '#64748b' }}>
                    {hasCustomHeader ? h!.slogan : 'نمایندگی رسمی ارکوپا ترکیه در افغانستان'}
                  </span>
                  <span className="inline-block w-12 h-[1px]" style={{ background: '#cbd5e1' }}></span>
                </div>
              )}
              {(hasCustomHeader ? h!.slogan_en : true) && (
                <p className="text-[9px] mt-0.5" style={{ color: '#94a3b8' }}>
                  {hasCustomHeader ? h!.slogan_en : 'واردات کننده مواد تعمیراتی از قبیل تخته ترکی و خورده باب ترکی'}
                </p>
              )}
            </div>
            
            {/* Contact Info */}
            <div className="flex-shrink-0 text-left text-[10px] space-y-0.5" dir="ltr" style={{ color: '#475569' }}>
              {hasCustomHeader && h?.phones?.length ? (
                h.phones.map((phone, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span style={{ fontSize: '8px', opacity: i === 0 ? 1 : 0 }}>📞</span>
                    <span className={i === 0 ? 'font-semibold' : 'font-medium'}>{phone}</span>
                  </div>
                ))
              ) : !hasCustomHeader ? (
                <>
                  <div className="flex items-center gap-1.5"><span style={{ fontSize: '8px' }}>📞</span><span className="font-semibold">0792668880</span></div>
                  <div className="flex items-center gap-1.5"><span style={{ fontSize: '8px', opacity: 0 }}>📞</span><span className="font-medium">0789668881</span></div>
                  <div className="flex items-center gap-1.5"><span style={{ fontSize: '8px', opacity: 0 }}>📞</span><span className="font-medium">0202214276</span></div>
                </>
              ) : null}
              {(hasCustomHeader ? h?.email : true) && (
                <div className="flex items-center gap-1.5 mt-1">
                  <span style={{ fontSize: '8px' }}>📧</span>
                  <span className="font-medium">{hasCustomHeader ? h!.email : 'Sniazi880@gmail.com'}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Address bar */}
          {(hasCustomHeader ? h?.address : true) && (
            <div className="mt-1.5 py-1 text-center text-[9px] rounded" style={{ background: '#f1f5f9', color: '#64748b' }}>
              📍 {hasCustomHeader ? h!.address : 'قوای مرکز جوار شفاخانه امنیت ملی، کابل، افغانستان'}
            </div>
          )}

          {/* Gradient Divider */}
          <div className="mt-1.5 h-[2px] rounded-full" style={{ background: 'linear-gradient(90deg, #2563eb, #1e3a5f, #2563eb)' }}></div>
        </div>

        {/* Invoice Title */}
        <div className="text-center mb-4">
          <div className="inline-block px-6 py-1 rounded-lg" style={{ background: '#1e3a5f' }}>
            <h2 className="text-base font-black text-white tracking-wide">فاکتور فروش</h2>
            <p className="text-[8px] text-blue-200 uppercase tracking-widest">SALES INVOICE</p>
          </div>
        </div>

        {/* Invoice Info Row */}
        <div className="flex justify-between items-start mb-4 text-[11px] p-2.5 rounded-lg" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <div className="space-y-1">
            <div className="flex gap-2">
              <span className="font-bold" style={{ color: '#334155' }}>مشتری:</span>
              <span className="font-bold text-black">{data.customerName}</span>
            </div>
            {data.customerPhone && (
              <div className="flex gap-2">
                <span className="font-bold" style={{ color: '#334155' }}>تماس:</span>
                <span style={{ direction: 'ltr', textAlign: 'right' }}>{data.customerPhone}</span>
              </div>
            )}
            {data.paymentType === 'installment' && data.guarantorName && (
              <div className="flex gap-2">
                <span className="font-bold" style={{ color: '#334155' }}>ضامن:</span>
                <span className="font-medium">{data.guarantorName}</span>
              </div>
            )}
          </div>
          <div className="text-left space-y-1">
            <div className="flex gap-2 justify-end items-center">
              <span className="font-black text-sm" style={{ color: '#2563eb' }}>{data.invoiceNumber}</span>
              <span className="font-bold" style={{ color: '#334155' }}>:فاکتور</span>
            </div>
            <div className="flex gap-2 justify-end">
              <span>{formatPersianDate(data.date)}</span>
              <span className="font-bold" style={{ color: '#334155' }}>:تاریخ</span>
            </div>
            <div className="flex gap-2 justify-end">
              <span className="font-bold px-2 py-0.5 rounded text-[11px]" style={{
                background: data.paymentType === 'cash' ? '#dcfce7' : '#fef3c7',
                color: data.paymentType === 'cash' ? '#166534' : '#92400e',
              }}>
                {data.paymentType === 'cash' ? 'نقدی' : 'قسط وار'}
              </span>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <table className="w-full border-collapse mb-4 text-[10px]">
          <thead>
            <tr style={{ background: '#1e3a5f' }}>
              <th className="p-1 text-center w-6 text-white font-bold" style={{ border: '1px solid #1e3a5f' }}>ش.م</th>
              <th className="p-1 text-right text-white font-bold" style={{ border: '1px solid #1e3a5f' }}>شرح کالا</th>
              <th className="p-1 text-center w-10 text-white font-bold" style={{ border: '1px solid #1e3a5f' }}>تعداد</th>
              <th className="p-1 text-center w-16 text-white font-bold" style={{ border: '1px solid #1e3a5f' }}>فی واحد</th>
              <th className="p-1 text-center w-14 text-white font-bold" style={{ border: '1px solid #1e3a5f' }}>تخفیف</th>
              <th className="p-1 text-center w-20 text-white font-bold" style={{ border: '1px solid #1e3a5f' }}>مبلغ کل</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => (
              <tr key={index} style={{ background: index % 2 === 0 ? '#f8fafc' : '#ffffff' }}>
                <td className="p-1 text-center" style={{ border: '1px solid #e2e8f0' }}>{index + 1}</td>
                <td className="p-1 text-right font-semibold" style={{ border: '1px solid #e2e8f0' }}>{item.name}</td>
                <td className="p-1 text-center" style={{ border: '1px solid #e2e8f0', fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(item.quantity)}
                </td>
                <td className="p-1 text-center" style={{ border: '1px solid #e2e8f0', fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(item.unitPrice)}
                </td>
                <td className="p-1 text-center" style={{ border: '1px solid #e2e8f0', fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(item.discount)}
                </td>
                <td className="p-1 text-center font-bold" style={{ border: '1px solid #e2e8f0', fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(item.total)}
                </td>
              </tr>
            ))}
            {/* Empty rows */}
            {Array.from({ length: Math.max(0, MIN_TABLE_ROWS - data.items.length) }).map((_, index) => (
              <tr key={`empty-${index}`} style={{ background: (data.items.length + index) % 2 === 0 ? '#f8fafc' : '#ffffff' }}>
                <td className="p-1.5 text-center h-5" style={{ border: '1px solid #e2e8f0' }}>&nbsp;</td>
                <td className="p-1" style={{ border: '1px solid #e2e8f0' }}>&nbsp;</td>
                <td className="p-1" style={{ border: '1px solid #e2e8f0' }}>&nbsp;</td>
                <td className="p-1" style={{ border: '1px solid #e2e8f0' }}>&nbsp;</td>
                <td className="p-1" style={{ border: '1px solid #e2e8f0' }}>&nbsp;</td>
                <td className="p-1" style={{ border: '1px solid #e2e8f0' }}>&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Brand Partners Logos */}
        <div className="mb-4 py-2.5 px-4 rounded-lg flex items-center justify-between" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <span className="text-[7px] font-bold" style={{ color: '#94a3b8', writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>OUR BRANDS</span>
          <img src={brandMetax} alt="Metax" className="h-9 w-auto object-contain" />
          <img src={brandAlbatur} alt="Albatur" className="h-9 w-auto object-contain" />
          <img src={brandArkopa} alt="Arkopa" className="h-9 w-auto object-contain" />
          <img src={brandMadwolf} alt="Mad Wolf" className="h-9 w-auto object-contain" />
        </div>

        {/* Totals Section */}
        <div className="flex justify-start mb-5" dir="rtl">
          <div className="w-60 text-[11px]">
            <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #e2e8f0' }}>
              <span className="font-bold" style={{ color: '#334155' }}>جمع کل:</span>
              <span className="font-medium" dir="ltr" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                AFN {formatNumber(data.subtotal)}
              </span>
            </div>
            <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #e2e8f0' }}>
              <span className="font-bold" style={{ color: '#334155' }}>تخفیف:</span>
              <span className="font-medium" dir="ltr" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums', color: '#ef4444' }}>
                AFN {formatNumber(data.totalDiscount)}
              </span>
            </div>
            <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #e2e8f0' }}>
              <span className="font-bold" style={{ color: '#334155' }}>قابل دریافت:</span>
              <span className="font-black" dir="ltr" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                AFN {formatNumber(data.totalAmount)}
              </span>
            </div>
            {data.paymentType === 'installment' && (
              <>
                <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #e2e8f0', background: '#f0fdf4' }}>
                  <span className="font-bold" style={{ color: '#166534' }}>پیش پرداخت:</span>
                  <span className="font-medium" dir="ltr" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums', color: '#166534' }}>
                    AFN {formatNumber(data.paidAmount || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-2 px-2 rounded-md mt-1" style={{ background: '#dc2626' }}>
                  <span className="font-black text-base text-white">باقیمانده:</span>
                  <span className="font-black text-base text-white" dir="ltr" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                    AFN {formatNumber(data.remainingAmount || 0)}
                  </span>
                </div>
              </>
            )}
            {data.paymentType === 'cash' && (
              <div className="flex justify-between py-2 px-2 rounded-md mt-1" style={{ background: '#1e3a5f' }}>
                <span className="font-black text-base text-white">وصول:</span>
                <span className="font-black text-base text-white" dir="ltr" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                  AFN {formatNumber(data.totalAmount)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Returned Items Section */}
        {data.returnedItems && data.returnedItems.length > 0 && (
          <div className="mb-4 p-2.5 rounded-lg text-[8px]" style={{ border: '2px solid #ef4444', background: '#fef2f2' }}>
            <div className="flex items-center gap-2 mb-2">
              <div className="px-2 py-0.5 rounded text-white font-black text-[9px]" style={{ background: '#ef4444' }}>
                اقلام مرجوعی
              </div>
              <span className="text-[7px] font-medium" style={{ color: '#dc2626' }}>
                RETURNED ITEMS
              </span>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr style={{ background: '#fecaca' }}>
                  <th className="p-1 text-center w-6 font-bold" style={{ border: '1px solid #fca5a5', color: '#991b1b' }}>ش.م</th>
                  <th className="p-1 text-right font-bold" style={{ border: '1px solid #fca5a5', color: '#991b1b' }}>نام کالا</th>
                  <th className="p-1 text-center w-12 font-bold" style={{ border: '1px solid #fca5a5', color: '#991b1b' }}>تعداد مرجوعی</th>
                  <th className="p-1 text-center w-20 font-bold" style={{ border: '1px solid #fca5a5', color: '#991b1b' }}>تاریخ برگشت</th>
                </tr>
              </thead>
              <tbody>
                {data.returnedItems.map((item, index) => (
                  <tr key={index} style={{ background: index % 2 === 0 ? '#fff5f5' : '#ffffff' }}>
                    <td className="p-1 text-center" style={{ border: '1px solid #fca5a5' }}>{index + 1}</td>
                    <td className="p-1 text-right font-semibold" style={{ border: '1px solid #fca5a5', color: '#991b1b' }}>{item.name}</td>
                    <td className="p-1 text-center font-bold" style={{ border: '1px solid #fca5a5', fontFamily: 'Inter, monospace', color: '#dc2626' }}>
                      {formatNumber(item.quantity)}
                    </td>
                    <td className="p-1 text-center" style={{ border: '1px solid #fca5a5', fontFamily: 'Inter, monospace' }}>
                      {formatPersianDate(item.returnDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.totalRefundAmount !== undefined && (
              <div className="flex justify-start mt-2">
                <div className="flex items-center gap-3 px-3 py-1.5 rounded-md" style={{ background: '#dc2626' }}>
                  <span className="font-black text-white text-[9px]">مجموع مبلغ مرجوعی:</span>
                  <span className="font-black text-white text-[10px]" dir="ltr" style={{ fontFamily: 'Inter, monospace' }}>
                    AFN {formatNumber(data.totalRefundAmount)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        </div>
        {/* End Main Content */}

        {/* Footer - fixed at bottom of A4 page */}
        <div style={{ position: 'absolute', bottom: '8mm', left: '10mm', right: '10mm' }}>
          <div className="flex justify-between pt-2 text-[11px]" style={{ borderTop: '1px solid #e2e8f0' }}>
            <div className="text-center">
              <div className="w-28 h-8 mb-1" style={{ borderBottom: '1.5px solid #1e3a5f' }}></div>
              <span className="font-semibold" style={{ color: '#475569' }}>امضای فروشنده</span>
            </div>
            <div className="text-center">
              <div className="w-28 h-8 mb-1" style={{ borderBottom: '1.5px solid #1e3a5f' }}></div>
              <span className="font-semibold" style={{ color: '#475569' }}>امضای مشتری</span>
            </div>
          </div>

          <div className="mt-4 pt-2 text-center text-[10px]" style={{ borderTop: '1px dashed #cbd5e1', color: '#94a3b8' }}>
            <p>با تشکر از خرید شما — از حسن اعتماد شما سپاسگزاریم</p>
            <p className="text-[8px] mt-0.5" style={{ color: '#cbd5e1' }}>Thank you for your business</p>
          </div>
        </div>
      </div>
    );
  }
);

InvoicePrint.displayName = 'InvoicePrint';
