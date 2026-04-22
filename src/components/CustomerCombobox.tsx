import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Search, User, X, Plus, Loader2 } from 'lucide-react';
import { Customer, useAddCustomer } from '@/hooks/useCustomers';

interface CustomerComboboxProps {
  customers: Customer[];
  value: string;
  onChange: (customerId: string) => void;
  placeholder?: string;
}

export const CustomerCombobox = ({
  customers,
  value,
  onChange,
  placeholder = '-- جستجو و انتخاب مشتری --',
}: CustomerComboboxProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const addCustomerMutation = useAddCustomer();

  const selectedCustomer = customers.find(c => c.id === value);

  const safeQuery = searchQuery.replace(/[<>'"`;\\]/g, '').toLowerCase();
  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(safeQuery) ||
    (c.phone?.includes(safeQuery) || false)
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [searchQuery]);

  const handleSelect = (customerId: string) => {
    onChange(customerId);
    setSearchQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleSelect(filtered[highlightedIndex].id);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {selectedCustomer && !isOpen ? (
        <div
          className="input-enterprise flex items-center justify-between cursor-pointer"
          onClick={() => { setIsOpen(true); setTimeout(() => inputRef.current?.focus(), 50); }}
        >
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
              {selectedCustomer.name.charAt(0)}
            </div>
            <span className="font-semibold text-sm">{selectedCustomer.name}</span>
            {selectedCustomer.phone && (
              <span className="text-xs text-muted-foreground">{selectedCustomer.phone}</span>
            )}
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onChange(''); }}
            className="p-1 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={14} className="text-muted-foreground" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setIsOpen(true); }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            className="input-enterprise pr-10 text-sm"
            placeholder={placeholder}
          />
        </div>
      )}

      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute z-50 top-full mt-1 w-full bg-popover border border-border rounded-xl shadow-lg max-h-64 overflow-auto"
        >
          {/* Quick Add Button */}
          {!showAddForm ? (
            <button
              onClick={() => { setShowAddForm(true); setTimeout(() => nameInputRef.current?.focus(), 50); }}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-primary hover:bg-primary/5 transition-colors border-b border-border"
            >
              <Plus size={16} />
              <span className="font-semibold">+ افزودن مشتری جدید</span>
            </button>
          ) : (
            <div className="p-3 border-b border-border bg-muted/30 space-y-2">
              <input
                ref={nameInputRef}
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="نام مشتری *"
                className="input-enterprise text-sm"
                onKeyDown={(e) => { if (e.key === 'Escape') { setShowAddForm(false); setNewName(''); setNewPhone(''); } }}
              />
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="شماره تماس (اختیاری)"
                className="input-enterprise text-sm"
                onKeyDown={(e) => { if (e.key === 'Escape') { setShowAddForm(false); setNewName(''); setNewPhone(''); } }}
              />
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    if (!newName.trim()) return;
                    const result = await addCustomerMutation.mutateAsync({
                      name: newName.trim(),
                      phone: newPhone.trim() || undefined,
                    });
                    if (result?.id) {
                      setTimeout(() => onChange(result.id), 300);
                    }
                    setNewName(''); setNewPhone(''); setShowAddForm(false); setIsOpen(false);
                  }}
                  disabled={!newName.trim() || addCustomerMutation.isPending}
                  className="flex-1 bg-primary text-primary-foreground text-sm py-1.5 rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  {addCustomerMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  ثبت
                </button>
                <button
                  onClick={() => { setShowAddForm(false); setNewName(''); setNewPhone(''); }}
                  className="px-3 py-1.5 text-sm rounded-lg hover:bg-muted transition-colors"
                >
                  انصراف
                </button>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              <User size={20} className="mx-auto mb-1 opacity-40" />
              مشتری یافت نشد
            </div>
          ) : (
            filtered.map((customer, index) => (
              <button
                key={customer.id}
                onClick={() => handleSelect(customer.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-right transition-colors text-sm ${
                  index === highlightedIndex ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
                } ${value === customer.id ? 'bg-primary/5 font-bold' : ''}`}
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                  {customer.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{customer.name}</p>
                  <p className="text-xs text-muted-foreground">{customer.phone || 'بدون شماره'}</p>
                </div>
                {Number(customer.debt) > 0 && (
                  <span className="text-[10px] text-destructive font-bold">بدهکار</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};