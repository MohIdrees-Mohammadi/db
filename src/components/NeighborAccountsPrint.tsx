 import { forwardRef } from 'react';
 import { formatNumber, formatPersianDate } from '@/lib/formatters';
 import companyLogo from '@/assets/company-logo.png';
 
 export interface NeighborAccountsReportData {
   generatedAt: string;
   totalBorrowed: number;
   totalLent: number;
   netBalance: number;
   lentTransactions: {
     neighborName: string;
     shopName: string | null;
     itemDescription: string;
     quantity: number;
     unitPrice: number;
     totalValue: number;
     date: string;
   }[];
   borrowedTransactions: {
     neighborName: string;
     shopName: string | null;
     itemDescription: string;
     quantity: number;
     unitPrice: number;
     totalValue: number;
     date: string;
   }[];
 }
 
 interface NeighborAccountsPrintProps {
   data: NeighborAccountsReportData;
 }
 
 export const NeighborAccountsPrint = forwardRef<HTMLDivElement, NeighborAccountsPrintProps>(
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
         <div className="text-center mb-4 bg-gradient-to-r from-indigo-700 to-indigo-500 text-white py-3 rounded-lg">
           <h2 className="text-lg font-black">گزارش حساب همسایه‌ها</h2>
           <p className="text-[10px] uppercase tracking-widest opacity-80">NEIGHBOR ACCOUNTS REPORT</p>
         </div>
 
         {/* Report Info */}
         <div className="flex justify-between items-center mb-4 text-[10px] bg-gray-50 p-3 rounded border border-gray-200">
           <div>
             <span className="font-bold text-gray-600">نوع گزارش: </span>
             <span className="font-medium">تراکنش‌های فعال</span>
           </div>
           <div className="text-left">
             <span className="font-bold text-gray-600">تاریخ تولید: </span>
             <span>{data.generatedAt}</span>
           </div>
         </div>
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* SUMMARY SECTION */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         <div className="mb-5">
           <div className="flex items-center gap-2 mb-3">
             <div className="w-1 h-5 bg-indigo-700 rounded-full"></div>
             <h3 className="text-sm font-black text-gray-800">خلاصه وضعیت</h3>
           </div>
           
           <div className="grid grid-cols-3 gap-3">
             {/* Borrowed (My Debts) */}
             <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
               <p className="text-[10px] text-indigo-600 font-medium mb-1">قرضه‌های من (باید برگردانم)</p>
               <p className="text-xl font-black text-indigo-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                 {formatNumber(data.totalBorrowed)} <span className="text-sm font-medium">AFN</span>
               </p>
             </div>
             
             {/* Lent (Others' Debts) */}
             <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
               <p className="text-[10px] text-emerald-600 font-medium mb-1">امانت‌ها (باید برگردانند)</p>
               <p className="text-xl font-black text-emerald-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                 {formatNumber(data.totalLent)} <span className="text-sm font-medium">AFN</span>
               </p>
             </div>
             
             {/* Net Balance */}
             <div className={`p-4 rounded-lg border ${data.netBalance >= 0 ? 'bg-green-700 text-white' : 'bg-red-700 text-white'}`}>
               <p className="text-[10px] font-medium mb-1 opacity-80">مانده خالص</p>
               <p className="text-xl font-black" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                 {data.netBalance >= 0 ? '+' : ''}{formatNumber(data.netBalance)} <span className="text-sm font-medium">AFN</span>
               </p>
             </div>
           </div>
         </div>
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* LENT TRANSACTIONS TABLE */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         {data.lentTransactions.length > 0 && (
           <div className="mb-5">
             <div className="flex items-center gap-2 mb-3">
               <div className="w-1 h-5 bg-emerald-600 rounded-full"></div>
               <h3 className="text-sm font-black text-gray-800">امانت‌های دیگران از من ({data.lentTransactions.length} مورد)</h3>
             </div>
             
             <table className="w-full border-collapse text-[10px]">
               <thead>
                 <tr className="bg-emerald-600 text-white">
                   <th className="border border-emerald-700 p-2 text-center w-8">ش.م</th>
                   <th className="border border-emerald-700 p-2 text-right">طرف معامله</th>
                   <th className="border border-emerald-700 p-2 text-right">شرح کالا</th>
                   <th className="border border-emerald-700 p-2 text-center w-14">تعداد</th>
                   <th className="border border-emerald-700 p-2 text-center w-24">فی واحد</th>
                   <th className="border border-emerald-700 p-2 text-center w-24">ارزش کل</th>
                   <th className="border border-emerald-700 p-2 text-center w-20">تاریخ</th>
                 </tr>
               </thead>
               <tbody>
                 {data.lentTransactions.map((t, index) => (
                   <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                     <td className="border border-gray-300 p-2 text-center">{index + 1}</td>
                     <td className="border border-gray-300 p-2 font-medium">
                       {t.neighborName}
                       {t.shopName && <span className="text-gray-500 text-[9px] block">{t.shopName}</span>}
                     </td>
                     <td className="border border-gray-300 p-2">{t.itemDescription}</td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(t.quantity)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(t.unitPrice)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center font-bold text-emerald-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(t.totalValue)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace' }}>
                       {formatPersianDate(t.date)}
                     </td>
                   </tr>
                 ))}
                 <tr className="bg-emerald-100 font-bold">
                   <td className="border border-gray-300 p-2 text-center" colSpan={5}>جمع امانت‌ها</td>
                   <td className="border border-gray-300 p-2 text-center text-emerald-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                     {formatNumber(data.totalLent)}
                   </td>
                   <td className="border border-gray-300 p-2"></td>
                 </tr>
               </tbody>
             </table>
           </div>
         )}
 
         {/* ═══════════════════════════════════════════════════════════════ */}
         {/* BORROWED TRANSACTIONS TABLE */}
         {/* ═══════════════════════════════════════════════════════════════ */}
         {data.borrowedTransactions.length > 0 && (
           <div className="mb-5">
             <div className="flex items-center gap-2 mb-3">
               <div className="w-1 h-5 bg-indigo-600 rounded-full"></div>
               <h3 className="text-sm font-black text-gray-800">قرضه‌های من از دیگران ({data.borrowedTransactions.length} مورد)</h3>
             </div>
             
             <table className="w-full border-collapse text-[10px]">
               <thead>
                 <tr className="bg-indigo-600 text-white">
                   <th className="border border-indigo-700 p-2 text-center w-8">ش.م</th>
                   <th className="border border-indigo-700 p-2 text-right">طرف معامله</th>
                   <th className="border border-indigo-700 p-2 text-right">شرح کالا</th>
                   <th className="border border-indigo-700 p-2 text-center w-14">تعداد</th>
                   <th className="border border-indigo-700 p-2 text-center w-24">فی واحد</th>
                   <th className="border border-indigo-700 p-2 text-center w-24">ارزش کل</th>
                   <th className="border border-indigo-700 p-2 text-center w-20">تاریخ</th>
                 </tr>
               </thead>
               <tbody>
                 {data.borrowedTransactions.map((t, index) => (
                   <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                     <td className="border border-gray-300 p-2 text-center">{index + 1}</td>
                     <td className="border border-gray-300 p-2 font-medium">
                       {t.neighborName}
                       {t.shopName && <span className="text-gray-500 text-[9px] block">{t.shopName}</span>}
                     </td>
                     <td className="border border-gray-300 p-2">{t.itemDescription}</td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(t.quantity)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(t.unitPrice)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center font-bold text-indigo-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                       {formatNumber(t.totalValue)}
                     </td>
                     <td className="border border-gray-300 p-2 text-center" style={{ fontFamily: 'Inter, monospace' }}>
                       {formatPersianDate(t.date)}
                     </td>
                   </tr>
                 ))}
                 <tr className="bg-indigo-100 font-bold">
                   <td className="border border-gray-300 p-2 text-center" colSpan={5}>جمع قرضه‌ها</td>
                   <td className="border border-gray-300 p-2 text-center text-indigo-700" style={{ fontFamily: 'Inter, monospace', fontVariantNumeric: 'tabular-nums' }}>
                     {formatNumber(data.totalBorrowed)}
                   </td>
                   <td className="border border-gray-300 p-2"></td>
                 </tr>
               </tbody>
             </table>
           </div>
         )}
 
         {/* Empty state */}
         {data.lentTransactions.length === 0 && data.borrowedTransactions.length === 0 && (
           <div className="text-center py-8 text-gray-500">
             <p>هیچ تراکنش فعالی وجود ندارد</p>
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
 
 NeighborAccountsPrint.displayName = 'NeighborAccountsPrint';