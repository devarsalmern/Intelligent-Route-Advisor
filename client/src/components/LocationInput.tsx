import { useState, useRef, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Loader2, MapPin, X, Search } from "lucide-react";
import type { LocationSuggestion } from "@shared/schema";
import { geocodeAddress } from "@/lib/routing";

interface LocationInputProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (loc: LocationSuggestion) => void;
  onClear: () => void;
  icon: React.ReactNode;
  "data-testid"?: string;
}

export default function LocationInput({
  placeholder,
  value,
  onChange,
  onSelect,
  onClear,
  icon,
  "data-testid": testId,
}: LocationInputProps) {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const results = await geocodeAddress(q);
      setSuggestions(results.slice(0, 6));
      setOpen(results.length > 0);
      setActiveIdx(-1);
    } catch {
      setSuggestions([]);
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (v: string) => {
    onChange(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(v), 350);
  };

  const handleSelect = (s: LocationSuggestion) => {
    onChange(s.label);
    onSelect(s);
    setOpen(false);
    setSuggestions([]);
    setActiveIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <span className="absolute left-3 z-10 pointer-events-none">
          {icon}
        </span>
        <Input
          data-testid={testId}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="pl-9 pr-9 bg-background border-border focus-visible:ring-primary/40 text-sm"
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          autoComplete="off"
        />
        <div className="absolute right-2 flex items-center">
          {loading && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
          )}
          {value && !loading && (
            <button
              data-testid={`${testId}-clear`}
              onClick={() => {
                onChange("");
                onClear();
                setSuggestions([]);
                setOpen(false);
              }}
              className="text-muted-foreground hover-elevate rounded-sm p-0.5"
              type="button"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Suggestions Dropdown */}
      {open && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-popover-border rounded-md shadow-xl overflow-hidden">
          <div className="px-2 py-1.5 border-b border-popover-border">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Search className="h-2.5 w-2.5" />
              {suggestions.length} result{suggestions.length !== 1 ? "s" : ""}
            </p>
          </div>
          {suggestions.map((s, i) => (
            <button
              key={i}
              data-testid={`suggestion-${i}`}
              className={`
                w-full text-left px-3 py-2.5 flex items-start gap-2.5
                transition-colors border-b border-popover-border/50 last:border-0
                ${i === activeIdx ? "bg-accent" : "hover-elevate"}
              `}
              onClick={() => handleSelect(s)}
              type="button"
            >
              <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground truncate">
                  {s.label.split(",")[0]}
                </p>
                <p className="text-xs text-muted-foreground truncate leading-tight mt-0.5">
                  {s.label.split(",").slice(1).join(",").trim() || s.country || ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
