import { useState, useEffect, useRef, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, RefreshCw, X, Package, Check, AlertCircle, Volume2, VolumeX } from "lucide-react";

interface ScannedItem {
  code: string;
  found: boolean;
  productName?: string;
  timestamp: number;
}

interface BarcodeScannerProps {
  onScan: (decodedText: string) => { found: boolean; productName?: string };
  onClose: () => void;
}

const BarcodeScanner = ({ onScan, onClose }: BarcodeScannerProps) => {
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const [scanHistory, setScanHistory] = useState<ScannedItem[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<string>("");
  const lastScanTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playBeep = useCallback((success: boolean) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.frequency.value = success ? 880 : 300;
      oscillator.type = success ? "sine" : "square";
      gain.gain.value = 0.15;
      oscillator.start();
      oscillator.stop(ctx.currentTime + (success ? 0.15 : 0.3));
    } catch {}
  }, [soundEnabled]);

  const startScanner = useCallback(async () => {
    setError(null);
    setIsStarting(true);

    try {
      if (scannerRef.current) {
        try { await scannerRef.current.stop(); } catch {}
        scannerRef.current = null;
      }

      const formatsToSupport = [
        0, 2, 3, 4, 5, 8, 9, 10, 14, 15,
      ];
      const scanner = new Html5Qrcode("barcode-reader", { formatsToSupport } as any);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 15,
          qrbox: { width: 280, height: 120 },
          aspectRatio: 1,
        },
        (decodedText) => {
          const now = Date.now();
          // Debounce: ignore same code within 2 seconds
          if (decodedText === lastScannedRef.current && now - lastScanTimeRef.current < 2000) {
            return;
          }
          lastScannedRef.current = decodedText;
          lastScanTimeRef.current = now;

          const result = onScan(decodedText);
          playBeep(result.found);

          setScanHistory(prev => [{
            code: decodedText,
            found: result.found,
            productName: result.productName,
            timestamp: now,
          }, ...prev.slice(0, 19)]);
        },
        () => {}
      );

      setIsStarting(false);
    } catch (err: any) {
      setIsStarting(false);
      if (err?.message?.includes("Permission")) {
        setError("دسترسی به دوربین رد شد. لطفاً اجازه دوربین را بدهید.");
      } else {
        setError("خطا در باز کردن دوربین. لطفاً دوباره تلاش کنید.");
      }
    }
  }, [onScan, playBeep]);

  useEffect(() => {
    startScanner();
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [startScanner]);

  const successCount = scanHistory.filter(s => s.found).length;
  const failCount = scanHistory.filter(s => !s.found).length;

  return (
    <div className="rounded-2xl overflow-hidden bg-card border-2 border-primary/30 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-3 bg-background border-b border-border">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Camera size={16} className="text-primary" />
          اسکن بارکد
          {scanHistory.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
              {scanHistory.length} اسکن
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted text-muted-foreground transition-all"
            title={soundEnabled ? "قطع صدا" : "فعال کردن صدا"}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Scanner Area */}
      <div className="relative bg-black">
        <div id="barcode-reader" className="w-full" />

        {/* Scanning overlay */}
        {!error && !isStarting && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-[280px] h-[120px] relative">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-3 border-l-3 border-primary rounded-tl-md" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-3 border-r-3 border-primary rounded-tr-md" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-3 border-l-3 border-primary rounded-bl-md" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-3 border-r-3 border-primary rounded-br-md" />
              <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent animate-scan-line" />
            </div>
          </div>
        )}

        {/* Loading */}
        {isStarting && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
              <Camera size={24} className="text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">در حال باز کردن دوربین...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex flex-col items-center justify-center py-12 gap-4 px-6">
            <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center">
              <X size={28} className="text-destructive" />
            </div>
            <p className="text-sm text-center text-destructive font-medium">{error}</p>
            <button
              onClick={startScanner}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-all"
            >
              <RefreshCw size={16} />
              تلاش دوباره
            </button>
          </div>
        )}
      </div>

      {/* Stats Bar */}
      {!error && !isStarting && (
        <div className="flex items-center justify-between p-2.5 bg-muted/50 border-t border-border text-xs">
          <div className="flex items-center gap-3">
            {successCount > 0 && (
              <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium">
                <Check size={13} /> {successCount} یافت شد
              </span>
            )}
            {failCount > 0 && (
              <span className="flex items-center gap-1 text-destructive font-medium">
                <AlertCircle size={13} /> {failCount} نامعلوم
              </span>
            )}
          </div>
          <p className="text-muted-foreground">
            📦 بارکد را مقابل دوربین بگیرید
          </p>
        </div>
      )}

      {/* Scan History */}
      {scanHistory.length > 0 && (
        <div className="max-h-40 overflow-y-auto border-t border-border">
          {scanHistory.map((item, i) => (
            <div
              key={`${item.code}-${item.timestamp}`}
              className={`flex items-center justify-between px-3 py-2 text-xs border-b border-border/50 last:border-0 animate-fade-in ${
                item.found ? "bg-green-50 dark:bg-green-950/20" : "bg-destructive/5"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {item.found ? (
                  <Check size={14} className="text-green-600 dark:text-green-400 shrink-0" />
                ) : (
                  <AlertCircle size={14} className="text-destructive shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {item.found ? item.productName : `کد: ${item.code}`}
                  </p>
                  {item.found && (
                    <p className="text-muted-foreground truncate">{item.code}</p>
                  )}
                </div>
              </div>
              <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                item.found
                  ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                  : "bg-destructive/10 text-destructive"
              }`}>
                {item.found ? "اضافه شد" : "نامعلوم"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BarcodeScanner;
