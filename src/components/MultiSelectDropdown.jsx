import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export default function MultiSelectDropdown({
  label,
  options,
  selected,
  onChange,
  placeholder = '전체 선택',
  counts = {},
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  const toggleOption = (opt) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const selectAllFiltered = () => {
    const merged = Array.from(new Set([...selected, ...filteredOptions]));
    onChange(merged);
  };

  const clearAll = (e) => {
    e?.stopPropagation();
    onChange([]);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center justify-between gap-2 w-full sm:min-w-[190px] px-3 py-2 rounded-lg text-[13px] transition-colors border ${
          selected.length > 0
            ? 'bg-[#FFFDF9] border-[#A50034]/60 text-[#1A1416] font-medium'
            : 'bg-[#FFFDF9] border-[#DFD4C3] text-[#2D2427] hover:border-[#A50034]/40'
        }`}
      >
        <div className="flex items-center gap-1.5 truncate">
          <span className="text-[#57534E] text-[12px] font-semibold shrink-0">{label}:</span>
          {selected.length === 0 ? (
            <span className="text-[#57534E] truncate">{placeholder}</span>
          ) : selected.length === 1 ? (
            <span className="text-[#A50034] font-semibold truncate">{selected[0]}</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#A50034] font-semibold tabular-nums">
              {selected.length}개 선택됨
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {selected.length > 0 && (
            <span
              role="button"
              tabIndex={0}
              onClick={clearAll}
              onKeyDown={(e) => e.key === 'Enter' && clearAll(e)}
              className="p-0.5 rounded hover:bg-[#F3ECE0] text-[#57534E] hover:text-[#A50034]"
              title="선택 해제"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-[#57534E] transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-64 rounded-xl bg-[#FFFDF9] border border-[#DFD4C3] shadow-lg overflow-hidden">
          <div className="bg-[#FAF7F0] px-3 py-2 border-b border-[#E6DDD0]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#57534E] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`${label} 검색...`}
                className="w-full pl-8 pr-2.5 py-1.5 text-[12px] bg-[#FFFDF9] border border-[#DFD4C3] rounded-md text-[#1A1416] placeholder-[#57534E]/70 focus:outline-none focus:border-[#A50034]"
              />
            </div>
            <div className="flex items-center justify-between mt-2 text-[11px]">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="text-[#A50034] font-semibold hover:underline"
              >
                표시 항목 전체 선택
              </button>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[#57534E] hover:text-[#1A1416]"
              >
                초기화
              </button>
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-[12px] text-[#57534E]">
                검색 결과가 없습니다.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selected.includes(opt);
                const count = counts[opt];
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOption(opt)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[12.5px] transition-colors ${
                      isSelected
                        ? 'bg-[#F3ECE0] text-[#1A1416] font-semibold'
                        : 'text-[#2D2427] hover:bg-[#FAF7F0]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          isSelected
                            ? 'lg-gradient-bg border-transparent text-white'
                            : 'bg-[#FFFDF9] border-[#DFD4C3]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                      <span className="truncate">{opt}</span>
                    </div>
                    {count !== undefined && (
                      <span className="text-[11px] text-[#57534E] tabular-nums shrink-0">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
