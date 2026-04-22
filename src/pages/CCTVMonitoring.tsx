import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useCameras, Camera } from '@/hooks/useCameras';
import { useIsAdmin } from '@/hooks/useUserRoles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import {
  Camera as CameraIcon, Plus, Grid3X3, Maximize2, Minimize2,
  Edit, Trash2, VideoOff, MapPin, Search, Filter, Eye, RefreshCw,
  Pause, Play, Download, ZoomIn, ZoomOut, Move, RotateCcw, Timer, X,
} from 'lucide-react';

const CATEGORIES = [
  { value: 'general', label: 'عمومی' },
  { value: 'warehouse', label: 'انبار' },
  { value: 'entrance', label: 'ورودی' },
  { value: 'office', label: 'دفتر' },
  { value: 'parking', label: 'پارکینگ' },
];

// ─── CameraControls ──────────────────────────────────────
interface CameraControlsProps {
  isPaused: boolean;
  onTogglePause: () => void;
  onReload: () => void;
  onSnapshot: () => void;
  onFullscreen: () => void;
  isFullscreen: boolean;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  autoRefreshInterval: number;
  onSetAutoRefreshInterval: (s: number) => void;
  status: 'loading' | 'online' | 'offline';
}

const CameraControls = ({
  isPaused, onTogglePause, onReload, onSnapshot, onFullscreen, isFullscreen,
  zoom, onZoomIn, onZoomOut, onZoomReset,
  autoRefresh, onToggleAutoRefresh, autoRefreshInterval, onSetAutoRefreshInterval,
  status,
}: CameraControlsProps) => (
  <div className="flex flex-wrap items-center gap-1.5 p-2 bg-black/60 backdrop-blur-sm rounded-xl">
    {/* Status badge */}
    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
      status === 'online' ? 'bg-green-500/20 text-green-400' :
      status === 'loading' ? 'bg-yellow-500/20 text-yellow-400' :
      'bg-red-500/20 text-red-400'
    }`}>
      <div className={`w-2 h-2 rounded-full ${
        status === 'online' ? 'bg-green-500 animate-pulse' :
        status === 'loading' ? 'bg-yellow-500 animate-pulse' :
        'bg-red-500'
      }`} />
      {status === 'online' ? 'آنلاین' : status === 'loading' ? 'بارگذاری' : 'آفلاین'}
    </div>

    <div className="w-px h-5 bg-white/20 mx-1" />

    {/* Playback */}
    <button onClick={onTogglePause} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors" title={isPaused ? 'ادامه' : 'توقف'}>
      {isPaused ? <Play size={14} /> : <Pause size={14} />}
    </button>
    <button onClick={onReload} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors" title="بارگذاری مجدد">
      <RefreshCw size={14} />
    </button>

    <div className="w-px h-5 bg-white/20 mx-1" />

    {/* Zoom */}
    <button onClick={onZoomOut} disabled={zoom <= 1} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors disabled:opacity-30" title="کوچکنمایی">
      <ZoomOut size={14} />
    </button>
    <span className="text-white text-[11px] font-mono min-w-[32px] text-center">{Math.round(zoom * 100)}%</span>
    <button onClick={onZoomIn} disabled={zoom >= 5} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors disabled:opacity-30" title="بزرگنمایی">
      <ZoomIn size={14} />
    </button>
    {zoom > 1 && (
      <button onClick={onZoomReset} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors" title="بازنشانی زوم">
        <RotateCcw size={14} />
      </button>
    )}

    <div className="w-px h-5 bg-white/20 mx-1" />

    {/* Snapshot */}
    <button onClick={onSnapshot} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors" title="ذخیره عکس">
      <Download size={14} />
    </button>

    {/* Fullscreen */}
    <button onClick={onFullscreen} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors" title={isFullscreen ? 'خروج' : 'تمام صفحه'}>
      {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
    </button>

    <div className="w-px h-5 bg-white/20 mx-1" />

    {/* Auto refresh */}
    <div className="flex items-center gap-1.5">
      <Timer size={13} className={autoRefresh ? 'text-green-400' : 'text-white/50'} />
      <Switch checked={autoRefresh} onCheckedChange={onToggleAutoRefresh} className="scale-75" />
      {autoRefresh && (
        <select
          value={autoRefreshInterval}
          onChange={e => onSetAutoRefreshInterval(Number(e.target.value))}
          className="bg-white/10 text-white text-[11px] rounded-md px-1.5 py-1 border-0 outline-none"
        >
          <option value={10}>10s</option>
          <option value={30}>30s</option>
          <option value={60}>60s</option>
          <option value={120}>2m</option>
        </select>
      )}
    </div>
  </div>
);

// ─── CameraCard (grid thumbnail) ─────────────────────────
const CameraCard = ({ camera, onClick, isAdmin, onEdit, onDelete }: {
  camera: Camera;
  onClick: () => void;
  isAdmin: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const streamSrc = useMemo(() => {
    const url = camera.stream_url;
    if (!url) return '';
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}_t=${refreshKey}`;
  }, [camera.stream_url, refreshKey]);

  const status: 'loading' | 'online' | 'offline' = !camera.is_active || hasError ? 'offline' : isLoading ? 'loading' : 'online';

  return (
    <div className="relative group rounded-2xl overflow-hidden border border-border/30 bg-black cursor-pointer hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5" onClick={onClick}>
      {/* Header overlay */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 via-black/40 to-transparent p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ring-2 ${
            status === 'online' ? 'bg-green-500 ring-green-500/30 animate-pulse' :
            status === 'loading' ? 'bg-yellow-500 ring-yellow-500/30 animate-pulse' :
            'bg-red-500 ring-red-500/30'
          }`} />
          <span className="text-white text-sm font-semibold truncate">{camera.name}</span>
        </div>
        <div className="flex items-center gap-1">
          {status === 'online' && (
            <span className="text-[10px] text-green-400 font-mono bg-green-500/10 px-2 py-0.5 rounded-full">● LIVE</span>
          )}
        </div>
      </div>

      {/* Bottom overlay */}
      <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {camera.location && (
              <span className="text-white/70 text-[11px] flex items-center gap-1">
                <MapPin size={11} />{camera.location}
              </span>
            )}
            <Badge variant="outline" className="text-[10px] text-white/60 border-white/20 bg-white/5">
              {CATEGORIES.find(c => c.value === camera.category)?.label || camera.category}
            </Badge>
          </div>
          {isAdmin && (
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors">
                <Edit size={13} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-red-400 transition-colors">
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feed */}
      <div className="aspect-video flex items-center justify-center bg-muted/5">
        {!camera.is_active ? (
          <div className="text-center text-white/40">
            <VideoOff size={32} className="mx-auto mb-1.5" />
            <p className="text-xs">غیرفعال</p>
          </div>
        ) : hasError ? (
          <div className="text-center text-white/40">
            <VideoOff size={32} className="mx-auto mb-1.5" />
            <p className="text-xs">آفلاین</p>
            <button onClick={(e) => { e.stopPropagation(); setHasError(false); setIsLoading(true); setRefreshKey(k => k + 1); }} className="mt-2 text-[11px] text-primary hover:underline">تلاش مجدد</button>
          </div>
        ) : (
          <>
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center z-5">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <img
              key={refreshKey}
              src={streamSrc}
              alt={camera.name}
              className={`w-full h-full object-contain transition-opacity ${isLoading ? 'opacity-0' : 'opacity-100'}`}
              onLoad={() => setIsLoading(false)}
              onError={() => { setHasError(true); setIsLoading(false); }}
            />
          </>
        )}
      </div>
    </div>
  );
};

// ─── CameraViewer (focused view with full controls) ──────
const CameraViewer = ({ camera, onClose }: { camera: Camera; onClose: () => void }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [autoRefreshInterval, setAutoRefreshInterval] = useState(30);

  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const freezeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoRefreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pausedSrcRef = useRef<string | null>(null);

  const streamSrc = useMemo(() => {
    if (isPaused) return pausedSrcRef.current || '';
    const url = camera.stream_url;
    if (!url) return '';
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}_t=${refreshKey}`;
  }, [camera.stream_url, refreshKey, isPaused]);

  const status: 'loading' | 'online' | 'offline' = !camera.is_active || hasError ? 'offline' : isLoading ? 'loading' : 'online';

  const handleReload = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    setIsPaused(false);
    pausedSrcRef.current = null;
    setRefreshKey(k => k + 1);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (!isPaused) {
      // Capture current frame via canvas
      const img = imgRef.current;
      if (img && img.naturalWidth > 0) {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        pausedSrcRef.current = canvas.toDataURL('image/png');
      }
    } else {
      pausedSrcRef.current = null;
      setRefreshKey(k => k + 1);
    }
    setIsPaused(p => !p);
  }, [isPaused]);

  const handleSnapshot = useCallback(() => {
    const img = imgRef.current;
    if (!img || img.naturalWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(img, 0, 0);
    const link = document.createElement('a');
    link.download = `${camera.name}_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [camera.name]);

  const handleBrowserFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen();
    }
  }, []);

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.5, 5));
  const handleZoomOut = () => { setZoom(z => { const nz = Math.max(z - 0.5, 1); if (nz === 1) setPan({ x: 0, y: 0 }); return nz; }); };
  const handleZoomReset = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom(z => {
      const nz = Math.max(1, Math.min(5, z + delta));
      if (nz === 1) setPan({ x: 0, y: 0 });
      return nz;
    });
  }, []);

  // Pan with drag
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  }, [zoom, pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  // Freeze detection
  useEffect(() => {
    if (!camera.is_active || hasError || isPaused) return;
    freezeTimerRef.current = setInterval(() => {
      const img = imgRef.current;
      if (img && img.complete && img.naturalWidth === 0) handleReload();
    }, 15000);
    return () => { if (freezeTimerRef.current) clearInterval(freezeTimerRef.current); };
  }, [camera.is_active, hasError, isPaused, handleReload]);

  // Auto refresh
  useEffect(() => {
    if (!autoRefresh || isPaused) return;
    autoRefreshTimerRef.current = setInterval(() => {
      setRefreshKey(k => k + 1);
      setIsLoading(true);
    }, autoRefreshInterval * 1000);
    return () => { if (autoRefreshTimerRef.current) clearInterval(autoRefreshTimerRef.current); };
  }, [autoRefresh, autoRefreshInterval, isPaused]);

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex flex-col" dir="rtl">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-black/50 border-b border-white/10">
        <div className="flex items-center gap-3">
          <CameraIcon size={18} className="text-primary" />
          <h2 className="text-white font-bold text-base">{camera.name}</h2>
          {camera.location && (
            <span className="text-white/50 text-xs flex items-center gap-1"><MapPin size={12} />{camera.location}</span>
          )}
          {isPaused && (
            <Badge className="bg-yellow-500/20 text-yellow-400 border-0 text-[10px]">⏸ متوقف</Badge>
          )}
        </div>
        <button onClick={onClose} className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Stream area */}
      <div
        className="flex-1 relative overflow-hidden flex items-center justify-center"
        style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {!camera.is_active || hasError ? (
          <div className="text-center text-white/40">
            <VideoOff size={56} className="mx-auto mb-3" />
            <p className="text-sm font-medium">{!camera.is_active ? 'کمره غیرفعال' : 'کمره آفلاین'}</p>
            {hasError && (
              <>
                <p className="text-xs mt-1 text-white/30 font-mono dir-ltr">{camera.stream_url}</p>
                <button onClick={handleReload} className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs transition-colors">
                  <RefreshCw size={14} />تلاش مجدد
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            {isLoading && !isPaused && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <img
              ref={imgRef}
              key={isPaused ? 'paused' : refreshKey}
              src={streamSrc}
              alt={camera.name}
              className="max-w-full max-h-full object-contain transition-transform duration-150"
              style={{
                transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
                opacity: isLoading && !isPaused ? 0 : 1,
              }}
              onLoad={() => setIsLoading(false)}
              onError={() => { setHasError(true); setIsLoading(false); }}
              draggable={false}
            />
            {/* Zoom hint when zoomed */}
            {zoom > 1 && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 text-white/60 text-[11px]">
                <Move size={12} />
                بکشید برای جابجایی
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom controls */}
      <div className="px-4 py-3 flex justify-center bg-black/50 border-t border-white/10">
        <CameraControls
          isPaused={isPaused}
          onTogglePause={handleTogglePause}
          onReload={handleReload}
          onSnapshot={handleSnapshot}
          onFullscreen={handleBrowserFullscreen}
          isFullscreen={!!document.fullscreenElement}
          zoom={zoom}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onZoomReset={handleZoomReset}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh(a => !a)}
          autoRefreshInterval={autoRefreshInterval}
          onSetAutoRefreshInterval={setAutoRefreshInterval}
          status={status}
        />
      </div>
    </div>
  );
};

// ─── Main Page ───────────────────────────────────────────
const CCTVMonitoring = () => {
  const { data: cameras = [], isLoading, addCamera, updateCamera, deleteCamera } = useCameras();
  const { isAdmin } = useIsAdmin();
  const [focusedCamera, setFocusedCamera] = useState<Camera | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingCamera, setEditingCamera] = useState<Camera | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formCategory, setFormCategory] = useState('general');
  const [formNotes, setFormNotes] = useState('');
  const [formActive, setFormActive] = useState(true);

  const resetForm = () => {
    setFormName(''); setFormUrl(''); setFormLocation('');
    setFormCategory('general'); setFormNotes(''); setFormActive(true);
  };

  const openEditDialog = (cam: Camera) => {
    setEditingCamera(cam);
    setFormName(cam.name);
    setFormUrl(cam.stream_url);
    setFormLocation(cam.location || '');
    setFormCategory(cam.category);
    setFormNotes(cam.notes || '');
    setFormActive(cam.is_active);
  };

  const handleSave = () => {
    if (!formName || !formUrl) return;
    const payload = {
      name: formName,
      stream_url: formUrl,
      location: formLocation || null,
      category: formCategory,
      notes: formNotes || null,
      is_active: formActive,
    };
    if (editingCamera) {
      updateCamera.mutate({ id: editingCamera.id, ...payload });
      setEditingCamera(null);
    } else {
      addCamera.mutate(payload);
      setShowAddDialog(false);
    }
    resetForm();
  };

  const filteredCameras = useMemo(() => {
    return cameras.filter(cam => {
      if (searchQuery && !cam.name.toLowerCase().includes(searchQuery.toLowerCase()) && !cam.location?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (filterCategory !== 'all' && cam.category !== filterCategory) return false;
      if (filterStatus === 'active' && !cam.is_active) return false;
      if (filterStatus === 'inactive' && cam.is_active) return false;
      return true;
    });
  }, [cameras, searchQuery, filterCategory, filterStatus]);

  const activeCameras = cameras.filter(c => c.is_active).length;
  const locations = [...new Set(cameras.map(c => c.location).filter(Boolean))];

  const formDialog = (
    <Dialog open={showAddDialog || !!editingCamera} onOpenChange={(open) => { if (!open) { setShowAddDialog(false); setEditingCamera(null); resetForm(); } }}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <CameraIcon size={18} className="text-primary" />
            </div>
            {editingCamera ? 'ویرایش کمره' : 'افزودن کمره جدید'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>نام کمره *</Label>
              <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="کمره ورودی ۱" />
            </div>
            <div className="space-y-2">
              <Label>دسته‌بندی</Label>
              <Select value={formCategory} onValueChange={setFormCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>آدرس جریان (Stream URL) *</Label>
            <Input value={formUrl} onChange={e => setFormUrl(e.target.value)} placeholder="http://192.168.1.100:8080/video" dir="ltr" className="text-left font-mono text-sm" />
            <p className="text-xs text-muted-foreground">فرمت پشتیبانی شده: MJPEG over HTTP</p>
          </div>
          <div className="space-y-2">
            <Label>موقعیت</Label>
            <Input value={formLocation} onChange={e => setFormLocation(e.target.value)} placeholder="انبار شماره ۱" />
          </div>
          <div className="space-y-2">
            <Label>یادداشت</Label>
            <Textarea value={formNotes} onChange={e => setFormNotes(e.target.value)} placeholder="توضیحات اضافی..." rows={2} />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={formActive} onChange={e => setFormActive(e.target.checked)} id="cam-active" className="rounded" />
            <Label htmlFor="cam-active">فعال</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setShowAddDialog(false); setEditingCamera(null); resetForm(); }}>انصراف</Button>
          <Button onClick={handleSave} disabled={!formName || !formUrl || addCamera.isPending || updateCamera.isPending}>
            {editingCamera ? 'بروزرسانی' : 'افزودن'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <CameraIcon className="text-primary" size={20} />
            </div>
            مانیتورینگ CCTV
          </h1>
          <p className="text-sm text-muted-foreground mt-1">نظارت زنده بر کمره‌های امنیتی — کلیک کنید برای مشاهده بزرگ</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowAddDialog(true)} className="gap-2 group">
            <Plus size={16} className="group-hover:rotate-90 transition-transform duration-300" /> افزودن کمره
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'کل کمره‌ها', value: cameras.length, color: 'primary' },
          { label: 'فعال', value: activeCameras, color: 'success' },
          { label: 'غیرفعال', value: cameras.length - activeCameras, color: 'destructive' },
          { label: 'موقعیت‌ها', value: locations.length, color: 'primary' },
        ].map((stat, i) => (
          <div key={i} className={`rounded-2xl bg-gradient-to-br from-${stat.color}/10 to-${stat.color}/5 border border-border/50 p-4 text-center transition-all hover:shadow-md hover:-translate-y-0.5`}>
            <p className={`text-2xl font-black font-inter tabular-nums text-${stat.color === 'primary' ? 'foreground' : stat.color}`}>{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-card border border-border p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="جستجو بر اساس نام یا موقعیت..." className="pr-10" />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-full sm:w-40">
              <Filter size={14} className="ml-2" />
              <SelectValue placeholder="دسته‌بندی" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه دسته‌ها</SelectItem>
              {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="وضعیت" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              <SelectItem value="active">فعال</SelectItem>
              <SelectItem value="inactive">غیرفعال</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Camera Grid */}
      {filteredCameras.length === 0 ? (
        <div className="rounded-2xl bg-card border border-border p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <CameraIcon size={28} className="opacity-30" />
          </div>
          <p className="text-base font-semibold text-foreground">
            {cameras.length === 0 ? 'هنوز کمره‌ای اضافه نشده' : 'کمره‌ای یافت نشد'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {cameras.length === 0 ? 'برای شروع، یک کمره جدید اضافه کنید' : 'فیلترهای جستجو را تغییر دهید'}
          </p>
        </div>
      ) : (
        <div className={`grid gap-4 ${
          filteredCameras.length === 1 ? 'grid-cols-1 max-w-2xl' :
          filteredCameras.length <= 4 ? 'grid-cols-1 sm:grid-cols-2' :
          'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}>
          {filteredCameras.map(cam => (
            <CameraCard
              key={cam.id}
              camera={cam}
              onClick={() => setFocusedCamera(cam)}
              isAdmin={!!isAdmin}
              onEdit={() => openEditDialog(cam)}
              onDelete={() => setDeleteTargetId(cam.id)}
            />
          ))}
        </div>
      )}

      {/* Focused Camera Viewer */}
      {focusedCamera && (
        <CameraViewer camera={focusedCamera} onClose={() => setFocusedCamera(null)} />
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کمره</AlertDialogTitle>
            <AlertDialogDescription>آیا مطمئن هستید که می‌خواهید این کمره را حذف کنید؟</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (deleteTargetId) deleteCamera.mutate(deleteTargetId); setDeleteTargetId(null); }}>حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {formDialog}
    </div>
  );
};

export default CCTVMonitoring;
