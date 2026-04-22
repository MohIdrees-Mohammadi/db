import { useState, useEffect, useRef, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, RefreshCw, X, ScanLine } from "lucide-react";

interface QRScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

const QRScanner = ({ onScan, onClose }: QRScannerProps) => {
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasScanned = useRef(false);

  const startScanner = useCallback(async () => {
    setError(null);
    setIsStarting(true);
    hasScanned.current = false;

    try {
      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
        } catch {}
        scannerRef.current = null;
      }

      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          if (!hasScanned.current) {
            hasScanned.current = true;
            scanner.stop().catch(() => {});
            onScan(decodedText);
          }
        },
        () => {} // ignore errors during scanning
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
  }, [onScan]);

  useEffect(() => {
    startScanner();
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [startScanner]);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-black/95 border-2 border-primary/30">
      {/* Header */}
      <div className="flex items-center justify-between p-3 bg-background/90 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Camera size={16} className="text-primary" />
          اسکن QR کد
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all duration-200"
        >
          <X size={18} />
        </button>
      </div>

      {/* Scanner Area */}
      <div className="relative" ref={containerRef}>
        <div id="qr-reader" className="w-full" />

        {/* Scanning animation overlay */}
        {!error && !isStarting && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-[250px] h-[250px] relative">
              {/* Corner markers */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-3 border-l-3 border-primary rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-3 border-r-3 border-primary rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-3 border-l-3 border-primary rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-3 border-r-3 border-primary rounded-br-lg" />
              {/* Scan line animation */}
              <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent animate-scan-line" />
            </div>
          </div>
        )}

        {/* Loading state */}
        {isStarting && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
              <Camera size={24} className="text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">در حال باز کردن دوربین...</p>
          </div>
        )}

        {/* Error state */}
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

      {/* Footer hint */}
      {!error && !isStarting && (
        <div className="p-3 bg-background/90 backdrop-blur-sm border-t border-border text-center">
          <p className="text-xs text-muted-foreground">
            📱 QR کد محصول را مقابل دوربین قرار دهید
          </p>
        </div>
      )}
    </div>
  );
};

export default QRScanner;
