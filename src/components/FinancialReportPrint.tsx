 import { forwardRef } from 'react';
 import { formatNumber, formatPersianDate } from '@/lib/formatters';
 import companyLogo from '@/assets/company-logo.png';
 
 export interface FinancialReportData {
   dateRange: string;
   generatedAt: string;
   // Summary metrics
   netSales: number;
   salesCount: number;
   totalCOGS: number;
   grossProfit: number;
   totalExpenses: number;
   totalRefunds: number;
   netProfit: number;
   profitMargin: number;
   totalReceivables: number;
   totalPayables: number;
   neighborLent: number;
   neighborBorrowed: number;
   // Detailed data
   salesDetails: {
     date: string;
     invoiceNumber: string;
     customer: string;
     amount: number;
     paymentType: string;
   }[];
   expenseDetails: {
     date: string;
     category: string;
     description: string;
     amount: number;
   }[];
   expenseBreakdown: {
     category: string;
     amount: number;
     percentage: number;
   }[];
 }
 
 interface FinancialReportPrintProps {
   data: FinancialReportData;
 }
 
 export const FinancialReportPrint = forwardRef<HTMLDivElement, FinancialReportPrintProps>(
   ({ data }, ref) => {
     return (
       <div
         ref={ref}
         className="hidden print:block bg-white text-black p-6 max-w-[210mm] mx-auto"
         dir="rtl"
         style={{ fontFamily: 'Vazirmatn, Arial, sans-serif', fontSize: '11px' }}
       >
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* HEADER */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         <div className="border-b-2 border-blue-800 pb-4 mb-4">
           <div className="flex items-start justify-between gap-4">
             <div className="flex-shrink-0">
               <img 
                 src={companyLogo} 
                 alt="Safi Ullah Niazi Group" 
                 className="w-20 h-auto"
               />
             </div>
             
             <div className="flex-1 text-center">
               <h1 className="text-xl font-black text-blue-800 mb-0.5">Safi Ullah Niazi Group</h1>
               <h2 className="text-base font-bold text-blue-700">صفی الله نیازی گروپ</h2>
             </div>
             
             <div className="flex-shrink-0 text-left text-[9px] text-gray-700 space-y-0.5" dir="ltr">
               <div>📞 0792668880</div>
               <div>📧 Sniazi880@gmail.com</div>
             </div>
           </div>
         </div>
 
         {/* Report Title */}
         <div className="text-center mb-4 bg-gradient-to-r from-blue-800 to-blue-600 text-white py-3 rounded-lg">
           <h2 className="text-lg font-black">گزارش مالی جامع</h2>
           <p className="text-[10px] uppercase tracking-widest opacity-80">COMPREHENSIVE FINANCIAL REPORT</p>
         </div>
 
         {/* Report Info */}
         <div className="flex justify-between items-center mb-4 text-[10px] bg-gray-50 p-3 rounded border border-gray-200">
           <div className="flex gap-4">
             <div>
               <span className="font-bold text-gray-600">بازه زمانی: </span>
               <span className="font-medium">{data.dateRange}</span>
             </div>
           </div>
           <div className="text-left">
             <span className="font-bold text-gray-600">تاریخ تولید: </span>
             <span>{data.generatedAt}</span>
           </div>
         </div>
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* EXECUTIVE SUMMARY */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         <div className="mb-5">
           <div className="flex items-center gap-2 mb-3">
             <div className="w-1 h-5 bg-blue-800 rounded-full"></div>
             <h3 className="text-sm font-black text-gray-800">خلاصه اجرایی</h3>
           </div>
           
           <table className="w-full border-collapse text-[10px]">
             <thead>
               <tr className="bg-blue-800 text-white">
                 <th className="border border-blue-900 p-2 text-right">شاخص</th>
                 <th className="border border-blue-900 p-2 text-center w-32">مبلغ (AFN)</th>
                 <th className="border border-blue-900 p-2 text-right">شاخص</th>
                 <th className="border border-blue-900 p-2 text-center w-32">مبلغ (AFN)</th>
               </tr>
             </thead>
             <tbody>
               <tr className="bg-white">
                 <td className="border border-gray-300 p-2 font-medium">خالص فروشات</td>
                 <td className="border border-gray-300 p-2 text-center font-bold text-green-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.netSales)}
                 </td>
                 <td className="border border-gray-300 p-2 font-medium">بهای تمام شده (COGS)</td>
                 <td className="border border-gray-300 p-2 text-center text-red-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.totalCOGS)}
                 </td>
               </tr>
               <tr className="bg-gray-50">
                 <td className="border border-gray-300 p-2 font-medium">سود ناخالص</td>
                 <td className="border border-gray-300 p-2 text-center font-bold text-blue-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.grossProfit)}
                 </td>
                 <td className="border border-gray-300 p-2 font-medium">مصارف عملیاتی</td>
                 <td className="border border-gray-300 p-2 text-center text-red-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.totalExpenses)}
                 </td>
               </tr>
               <tr className="bg-white">
                 <td className="border border-gray-300 p-2 font-medium">برگشتی‌ها</td>
                 <td className="border border-gray-300 p-2 text-center text-orange-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.totalRefunds)}
                 </td>
                 <td className="border border-gray-300 p-2 font-medium">مطالبات (طلب از مشتریان)</td>
                 <td className="border border-gray-300 p-2 text-center text-amber-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.totalReceivables)}
                 </td>
               </tr>
               <tr className="bg-gray-50">
                 <td className="border border-gray-300 p-2 font-medium">بدهی به تأمین‌کنندگان</td>
                 <td className="border border-gray-300 p-2 text-center text-orange-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.totalPayables)}
                 </td>
                 <td className="border border-gray-300 p-2 font-medium">امانات به همسایه‌ها</td>
                 <td className="border border-gray-300 p-2 text-center text-green-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.neighborLent)}
                 </td>
               </tr>
               <tr className="bg-white">
                 <td className="border border-gray-300 p-2 font-medium">قرضه از همسایه‌ها</td>
                 <td className="border border-gray-300 p-2 text-center text-blue-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.neighborBorrowed)}
                 </td>
                 <td className="border border-gray-300 p-2 font-bold text-gray-800">تعداد فروشات</td>
                 <td className="border border-gray-300 p-2 text-center font-bold" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {formatNumber(data.salesCount)}
                 </td>
               </tr>
             </tbody>
           </table>
 
           {/* Net Profit Box */}
           <div className={`mt-3 p-3 rounded-lg text-white ${data.netProfit >= 0 ? 'bg-green-700' : 'bg-red-700'}`}>
             <div className="flex justify-between items-center">
               <div>
                 <span className="text-[10px] opacity-80">سود خالص عملیاتی</span>
                 <p className="text-xl font-black" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {data.netProfit < 0 && '-'}{formatNumber(Math.abs(data.netProfit))} <span className="text-sm font-medium">AFN</span>
                 </p>
               </div>
               <div className="text-left">
                 <span className="text-[10px] opacity-80">حاشیه سود</span>
                 <p className="text-xl font-black" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                   {data.profitMargin >= 0 ? '+' : ''}{data.profitMargin.toFixed(1)}%
                 </p>
               </div>
             </div>
           </div>
         </div>
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* EXPENSE BREAKDOWN TABLE */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         {data.expenseBreakdown.length > 0 && (
           <div className="mb-5">
             <div className="flex items-center gap-2 mb-3">
               <div className="w-1 h-5 bg-red-600 rounded-full"></div>
               <h3 className="text-sm font-black text-gray-800">تفکیک مصارف</h3>
             </div>
             
             <table className="w-full border-collapse text-[10px]">
               <thead>
                 <tr className="bg-red-700 text-white">
                   <th className="border border-red-800 p-2 text-center w-8">ش.م</th>
                   <th className="border border-red-800 p-2 text-right">دسته‌بندی</th>
                   <th className="border border-red-800 p-2 text-center w-28">مبلغ (AFN)</th>
                   <th className="border border-red-800 p-2 text-center w-20">درصد</th>
                 </tr>
               </thead>
               <tbody>
                 {data.expenseBreakdown.map((item, index) => (
                   <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                     <td className="border border-gray-300 p-2 text-center">{index + 1}</td>
                     <td className="border border-gray-300 p-2 font-medium">{item.category}</td>
                     <td className="border border-gray-300 p-2 text-center font-bold" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(item.amount)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {item.percentage.toFixed(1)}%
                     </td>
                   </tr>
                 ))}
                 <tr className="bg-red-100 font-bold">
                   <td className="border border-gray-300 p-2 text-center" colSpan={2}>مجموع مصارف</td>
                   <td className="border border-gray-300 p-2 text-center text-red-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                     {formatNumber(data.totalExpenses)}
                   </td>
                   <td className="border border-gray-300 p-2 text-center">100%</td>
                 </tr>
               </tbody>
             </table>
           </div>
         )}
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* RECENT SALES TABLE */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         {data.salesDetails.length > 0 && (
           <div className="mb-5">
             <div className="flex items-center gap-2 mb-3">
               <div className="w-1 h-5 bg-green-600 rounded-full"></div>
               <h3 className="text-sm font-black text-gray-800">فهرست فروشات ({Math.min(data.salesDetails.length, 10)} از {data.salesDetails.length})</h3>
             </div>
             
             <table className="w-full border-collapse text-[10px]">
               <thead>
                 <tr className="bg-green-700 text-white">
                   <th className="border border-green-800 p-2 text-center w-8">ش.م</th>
                   <th className="border border-green-800 p-2 text-center w-20">تاریخ</th>
                   <th className="border border-green-800 p-2 text-center w-24">شماره فاکتور</th>
                   <th className="border border-green-800 p-2 text-right">مشتری</th>
                   <th className="border border-green-800 p-2 text-center w-20">نوع پرداخت</th>
                   <th className="border border-green-800 p-2 text-center w-28">مبلغ (AFN)</th>
                 </tr>
               </thead>
               <tbody>
                 {data.salesDetails.slice(0, 10).map((sale, index) => (
                   <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                     <td className="border border-gray-300 p-2 text-center">{index + 1}</td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace' }}>
                       {formatPersianDate(sale.date)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center font-medium text-blue-700" style={{ fontFamily: 'Inter, monospace' }}>
                       {sale.invoiceNumber}
                     </td>
                     <td className="border border-gray-300 p-2">{sale.customer || 'مشتری عمومی'}</td>
                     <td className="border border-gray-300 p-2 text-center">
                       <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${sale.paymentType === 'cash' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                         {sale.paymentType === 'cash' ? 'نقدی' : 'نسیه'}
                       </span>
                     </td>
                     <td className="border border-gray-300 p-2 text-center font-bold" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(sale.amount)}
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
         )}
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* RECENT EXPENSES TABLE */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         {data.expenseDetails.length > 0 && (
           <div className="mb-5">
             <div className="flex items-center gap-2 mb-3">
               <div className="w-1 h-5 bg-orange-600 rounded-full"></div>
               <h3 className="text-sm font-black text-gray-800">فهرست مصارف ({Math.min(data.expenseDetails.length, 10)} از {data.expenseDetails.length})</h3>
             </div>
             
             <table className="w-full border-collapse text-[10px]">
               <thead>
                 <tr className="bg-orange-600 text-white">
                   <th className="border border-orange-700 p-2 text-center w-8">ش.م</th>
                   <th className="border border-orange-700 p-2 text-center w-20">تاریخ</th>
                   <th className="border border-orange-700 p-2 text-center w-28">دسته‌بندی</th>
                   <th className="border border-orange-700 p-2 text-right">شرح</th>
                   <th className="border border-orange-700 p-2 text-center w-28">مبلغ (AFN)</th>
                 </tr>
               </thead>
               <tbody>
                 {data.expenseDetails.slice(0, 10).map((expense, index) => (
                   <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                     <td className="border border-gray-300 p-2 text-center">{index + 1}</td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace' }}>
                       {formatPersianDate(expense.date)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center font-medium">{expense.category}</td>
                     <td className="border border-gray-300 p-2">{expense.description || '-'}</td>
                     <td className="border border-gray-300 p-2 text-center font-bold text-red-600" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(expense.amount)}
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
         )}
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* SIGNATURE & FOOTER */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         <div className="flex justify-between mt-8 pt-4 border-t-2 border-gray-300 text-[10px]">
           <div className="text-center">
             <div className="w-32 border-b-2 border-black mb-2 h-10"></div>
             <span className="font-medium text-gray-700">تهیه کننده</span>
           </div>
           <div className="text-center">
             <div className="w-32 border-b-2 border-black mb-2 h-10"></div>
             <span className="font-medium text-gray-700">تأیید مدیریت</span>
           </div>
         </div>
 
         <div className="mt-4 pt-2 border-t border-dashed border-gray-400 text-center text-[9px] text-gray-500">
           <p>این گزارش توسط سیستم مدیریت صفی الله نیازی گروپ تولید شده است</p>
           <p className="text-[8px] mt-0.5 text-gray-400">Generated by Safi Ullah Niazi Group Management System</p>
         </div>
       </div>
     );
   }
 );
 
 FinancialReportPrint.displayName = 'FinancialReportPrint';