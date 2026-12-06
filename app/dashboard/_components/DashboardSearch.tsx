"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type FocusEvent } from "react";
import { useRouter } from "next/navigation";
import { dashboardSearchItems, Icon } from "./Sidebar";

const suggestionsId = "dashboard-page-suggestions";

export default function DashboardSearch() {
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const suggestions = useMemo(() => {
    const text = query.trim().toLowerCase();
    return dashboardSearchItems.filter((item) => !text || item.label.toLowerCase().includes(text));
  }, [query]);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !searchRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  function chooseSuggestion(index: number) {
    const selected = suggestions[index];
    if (!selected) return;
    setOpen(false);
    setQuery("");
    router.push(selected.href);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => open ? (index + 1) % suggestions.length : 0);
      return;
    }
    if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => open ? (index - 1 + suggestions.length) % suggestions.length : suggestions.length - 1);
      return;
    }
    if (event.key === "Enter" && open && suggestions.length > 0) {
      event.preventDefault();
      chooseSuggestion(activeIndex);
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
    }
  }

  return (
    <div className="dashboard-search-wrap" ref={searchRef} onBlur={handleBlur}>
      <label className="dashboard-search">
        <Icon name="search" size={17} />
        <input
          aria-label="Search dashboard pages"
          aria-autocomplete="list"
          aria-controls={suggestionsId}
          aria-expanded={open}
          aria-activedescendant={open && suggestions.length > 0 ? `${suggestionsId}-${activeIndex}` : undefined}
          role="combobox"
          placeholder="Search pages..."
          value={query}
          onFocus={() => { setOpen(true); setActiveIndex(0); }}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActiveIndex(0); }}
          onKeyDown={handleKeyDown}
        />
      </label>
      {open && (
        <div className="dashboard-search-suggestions" id={suggestionsId} role="listbox" aria-label="Dashboard pages">
          {suggestions.length > 0 ? suggestions.map((item, index) => (
            <button
              className={`dashboard-search-suggestion${index === activeIndex ? " active" : ""}`}
              id={`${suggestionsId}-${index}`}
              key={item.href}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => chooseSuggestion(index)}
            >
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
              <Icon name="arrow" size={13} />
            </button>
          )) : (
            <p className="dashboard-search-empty" role="status">No matching dashboard pages.</p>
          )}
        </div>
      )}
    </div>
  );
}
