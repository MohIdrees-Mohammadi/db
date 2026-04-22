import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Search, Shield, ChevronDown, Plus, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAddGuarantor } from '@/hooks/useGuarantors';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface Guarantor {
  id: string;
  name: string;
  phone: string | null;
  relation: string | null;
}

interface GuarantorComboboxProps {
  guarantors: Guarantor[];
  value: string;
  onChange: (guarantorId: string) => void;
  placeholder?: string;
  className?: string;
}

export const GuarantorCombobox = ({
  guarantors,
  value,
  onChange,
  placeholder = '-- جستجوی ضامن --',
  className,
}: GuarantorComboboxProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const addGuarantorMutation = useAddGuarantor();
  const selectedGuarantor = guarantors.find(g => g.id === value);

  const filtered = guarantors.filter(g =>
    g.name.toLowerCase().includes(search.toLowerCase()) ||
    (g.phone?.includes(search) || false)
  );

  useEffect(() => { setHighlightedIndex(0); }, [search]);

  useEffect(() => {
    if (isOpen && listRef.current) {
      const item = listRef.current.children[highlightedIndex] as HTMLElement;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
        setShowAddForm(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (showAddForm) {
      setTimeout(() => nameInputRef.current?.focus(), 50);
    }
  }, [showAddForm]);

  const handleSelect = (id: string) => {
    onChange(id);
    setIsOpen(false);
    setSearch('');
    setShowAddForm(false);
  };

  const handleQuickAdd = async () => {
    if (!newName.trim()) return;
    try {
      const result = await addGuarantorMutation.mutateAsync({
        name: newName.trim(),
        phone: newPhone.trim() || undefined,
        relation: newRelation.trim() || undefined,
      });
      if (result?.id) {
        setTimeout(() => onChange(result.id), 300);
      }
      setNewName('');
      setNewPhone('');
      setNewRelation('');
      setShowAddForm(false);
      setIsOpen(false);
    } catch {}
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => prev < filtered.length - 1 ? prev + 1 : prev);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : 0);
        break;
      case 'Enter':
        e.preventDefault();
        if (filtered[highlightedIndex]) handleSelect(filtered[highlightedIndex].id);
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearch('');
        setShowAddForm(false);
        break;
      case 'Tab':
        setIsOpen(false);
        setSearch('');
        setShowAddForm(false);
        break;
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        className={cn(
          "input-enterprise flex items-center gap-2 cursor-pointer transition-all",
          isOpen && "ring-2 ring-warning/50 border-warning"
        )}
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
      >
        {isOpen ? (
          <>
            <Search size={16} className="text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setShowAddForm(false); }}
              onKeyDown={handleKeyDown}
              placeholder="جستجوی ضامن..."
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
              autoFocus
            />
          </>
        ) : (
          <>
            <Shield size={16} className="text-muted-foreground shrink-0" />
            <span className={cn(
              "flex-1 text-sm truncate",
              !selectedGuarantor && "text-muted-foreground"
            )}>
              {selectedGuarantor
                ? `${selectedGuarantor.name}${selectedGuarantor.phone ? ` - ${selectedGuarantor.phone}` : ''}`
                : placeholder
              }
            </span>
            <ChevronDown size={16} className="text-muted-foreground shrink-0" />
          </>
        )}
      </div>

      {isOpen && (
        <ul
          ref={listRef}
          className="absolute z-50 w-full mt-1 max-h-72 overflow-auto rounded-xl border border-border bg-background shadow-xl animate-fade-in"
        >
          {/* Quick Add Form */}
          {showAddForm ? (
            <li className="p-3 border-b border-border space-y-2">
              <p className="text-xs font-semibold text-warning mb-2">افزودن ضامن جدید</p>
              <Input
                ref={nameInputRef}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="نام ضامن *"
                className="h-8 text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter') handleQuickAdd(); if (e.key === 'Escape') setShowAddForm(false); }}
              />
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="شماره تماس (اختیاری)"
                className="h-8 text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter') handleQuickAdd(); if (e.key === 'Escape') setShowAddForm(false); }}
              />
              <Input
                value={newRelation}
                onChange={(e) => setNewRelation(e.target.value)}
                placeholder="نسبت (اختیاری)"
                className="h-8 text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter') handleQuickAdd(); if (e.key === 'Escape') setShowAddForm(false); }}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleQuickAdd}
                  disabled={!newName.trim() || addGuarantorMutation.isPending}
                  className="flex-1 h-8 text-xs"
                >
                  {addGuarantorMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  <span className="mr-1">ثبت</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setShowAddForm(false); setNewName(''); setNewPhone(''); setNewRelation(''); }}
                  className="h-8 text-xs"
                >
                  انصراف
                </Button>
              </div>
            </li>
          ) : (
            <li
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-warning hover:bg-warning/5 transition-colors border-b border-border cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-warning/10 flex items-center justify-center">
                <Plus size={15} className="text-warning" />
              </div>
              افزودن ضامن جدید
            </li>
          )}

          {/* Guarantor List */}
          {!showAddForm && (
            <>
              {filtered.length === 0 ? (
                <li className="px-4 py-3 text-sm text-muted-foreground text-center">
                  ضامنی یافت نشد
                </li>
              ) : (
                filtered.map((g, index) => (
                  <li
                    key={g.id}
                    onClick={() => handleSelect(g.id)}
                    className={cn(
                      "px-4 py-3 text-sm cursor-pointer transition-colors flex items-center justify-between gap-2",
                      index === highlightedIndex && "bg-warning/10 text-warning",
                      value === g.id && "bg-warning text-warning-foreground font-bold",
                      index !== highlightedIndex && value !== g.id && "hover:bg-muted"
                    )}
                  >
                    <span className="font-medium truncate">{g.name}</span>
                    {g.phone && (
                      <span className={cn(
                        "text-xs shrink-0",
                        value === g.id ? "text-warning-foreground/70" : "text-muted-foreground"
                      )}>
                        {g.phone}
                      </span>
                    )}
                  </li>
                ))
              )}
            </>
          )}
        </ul>
      )}
    </div>
  );
};