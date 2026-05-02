import { useState, useRef, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, X } from "lucide-react";
import type { LocationSuggestion, Coordinate } from "@shared/schema";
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
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const results = await geocodeAddress(q);
      setSuggestions(results.slice(0, 5));
      setOpen(results.length > 0);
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
    debounceRef.current = setTimeout(() => fetchSuggestions(v), 400);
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
        <span className="absolute left-3 z-10 pointer-events-none text-muted-foreground">
          {icon}
        </span>
        <Input
          data-testid={testId}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          className="pl-9 pr-9 bg-background border-border focus-visible:ring-primary/40"
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          autoComplete="off"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          {value && !loading && (
            <button
              data-testid={`${testId}-clear`}
              onClick={() => { onChange(""); onClear(); setSuggestions([]); setOpen(false); }}
              className="text-muted-foreground hover-elevate rounded-sm p-0.5"
              type="button"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {open && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-popover-border rounded-md shadow-lg overflow-hidden">
          {suggestions.map((s, i) => (
            <button
              key={i}
              data-testid={`suggestion-${i}`}
              className="w-full text-left px-3 py-2.5 flex items-start gap-2.5 hover-elevate transition-colors"
              onClick={() => {
                onChange(s.label);
                onSelect(s);
                setOpen(false);
                setSuggestions([]);
              }}
              type="button"
            >
              <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{s.label.split(",")[0]}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {s.label.split(",").slice(1).join(",").trim()}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
