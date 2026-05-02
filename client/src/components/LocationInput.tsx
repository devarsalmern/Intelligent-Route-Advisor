import { useState, useRef, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Loader2, MapPin, X, Search, Star } from "lucide-react";
import type { LocationSuggestion } from "@shared/schema";
import { geocodeAddress } from "@/lib/routing";
import { VILNIUS_POPULAR_PLACES, PAKISTAN_POPULAR_PLACES } from "@/lib/vilnius-places";

const ALL_QUICK_PLACES = [...VILNIUS_POPULAR_PLACES, ...PAKISTAN_POPULAR_PLACES];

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
  const [showQuick, setShowQuick] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      setShowQuick(false);
      return;
    }

    // First filter quick places locally (instant)
    const localMatches = ALL_QUICK_PLACES.filter((p) =>
      p.label.toLowerCase().includes(q.toLowerCase())
    ).slice(0, 3);

    if (localMatches.length > 0) {
      setSuggestions(localMatches);
      setOpen(true);
    }

    // Then fetch from API
    setLoading(true);
    try {
      const results = await geocodeAddress(q);
      // Merge: API results first, then local that aren't duplicated
      const merged = [
        ...results.slice(0, 5),
        ...localMatches.filter(
          (lm) => !results.some((r) => r.lat === lm.lat && r.lng === lm.lng)
        ),
      ].slice(0, 7);
      setSuggestions(merged);
      setOpen(merged.length > 0);
      setActiveIdx(-1);
    } catch {
      setSuggestions(localMatches);
      setOpen(localMatches.length > 0);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (v: string) => {
    onChange(v);
    setShowQuick(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(v), 300);
  };

  const handleFocus = () => {
    if (!value) {
      setShowQuick(true);
      setOpen(false);
    } else if (suggestions.length > 0) {
      setOpen(true);
    }
  };

  const handleSelect = (s: LocationSuggestion) => {
    onChange(s.label);
    onSelect(s);
    setOpen(false);
    setShowQuick(false);
    setSuggestions([]);
    setActiveIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const list = showQuick ? ALL_QUICK_PLACES.slice(0, 8) : suggestions;
    if (!list.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, list.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      handleSelect(list[activeIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setShowQuick(false);
    }
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowQuick(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const quickPlaces = ALL_QUICK_PLACES.slice(0, 8);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <span className="absolute left-3 z-10 pointer-events-none">{icon}</span>
        <Input
          data-testid={testId}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          placeholder={placeholder}
          className="pl-9 pr-9 bg-background border-border focus-visible:ring-primary/40 text-sm"
          autoComplete="off"
        />
        <div className="absolute right-2 flex items-center">
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          {value && !loading && (
            <button
              data-testid={`${testId}-clear`}
              onClick={() => { onChange(""); onClear(); setSuggestions([]); setOpen(false); setShowQuick(false); }}
              className="text-muted-foreground hover-elevate rounded-sm p-0.5"
              type="button"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick places dropdown (shown on empty focus) */}
      {showQuick && !value && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-popover-border rounded-md shadow-xl overflow-hidden">
          <div className="px-3 py-2 border-b border-popover-border bg-accent/30 flex items-center gap-2">
            <Star className="h-3 w-3 text-amber-500" />
            <span className="text-xs font-semibold text-foreground">Popular Places</span>
            <span className="text-xs text-muted-foreground ml-auto">Vilnius · Pakistan</span>
          </div>
          {quickPlaces.map((place, i) => (
            <button
              key={i}
              data-testid={`quick-place-${i}`}
              className={`w-full text-left px-3 py-2 flex items-center gap-2.5 border-b border-popover-border/40 last:border-0 transition-colors ${i === activeIdx ? "bg-accent" : "hover-elevate"}`}
              onClick={() => handleSelect(place)}
              type="button"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-foreground truncate">{place.label.split(",")[0]}</p>
                <p className="text-xs text-muted-foreground truncate">{place.label.split(",").slice(1).join(",").trim()}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Search results dropdown */}
      {open && !showQuick && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-popover-border rounded-md shadow-xl overflow-hidden">
          <div className="px-3 py-1.5 border-b border-popover-border bg-accent/20 flex items-center gap-1.5">
            <Search className="h-2.5 w-2.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {loading ? "Searching..." : `${suggestions.length} results`}
            </span>
          </div>
          {suggestions.map((s, i) => (
            <button
              key={i}
              data-testid={`suggestion-${i}`}
              className={`w-full text-left px-3 py-2.5 flex items-start gap-2.5 border-b border-popover-border/40 last:border-0 transition-colors ${i === activeIdx ? "bg-accent" : "hover-elevate"}`}
              onClick={() => handleSelect(s)}
              type="button"
            >
              <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground truncate">{s.label.split(",")[0]}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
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
