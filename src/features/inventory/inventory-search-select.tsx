'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Input } from '@/components/ui/input';
import { SELECT_CLASS } from '@/features/inventory/inventory-constants';
import {
  filterInventorySearchOptions,
  indexInventorySearchOptions,
  type InventorySearchOption,
} from '@/features/inventory/inventory-search';

export function InventorySearchSelect({
  id,
  label,
  value,
  onChange,
  options,
  emptyLabel = 'Select item',
  searchPlaceholder = 'Search name, short name, size, or brand…',
  disabled = false,
  notFoundLabel,
  onNotFound,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly InventorySearchOption[];
  emptyLabel?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  notFoundLabel?: string;
  onNotFound?: () => void;
}) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const listId = `${fieldId}-options`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const indexed = useMemo(() => indexInventorySearchOptions(options), [options]);
  const filtered = useMemo(() => filterInventorySearchOptions(indexed, search), [indexed, search]);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const element = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    element?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  function close(restoreFocus = false) {
    setOpen(false);
    setSearch('');
    setActiveIndex(-1);
    if (restoreFocus) triggerRef.current?.focus();
  }

  function openList() {
    const selectedIndex = options.findIndex((option) => option.value === value && !option.disabled);
    setSearch('');
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function choose(next: string) {
    onChange(next);
    close(true);
  }

  function move(direction: 1 | -1) {
    let index = activeIndex;
    for (let count = 0; count < filtered.length; count += 1) {
      if (index < 0) index = direction === 1 ? 0 : filtered.length - 1;
      else index = (index + direction + filtered.length) % filtered.length;
      if (!filtered[index]?.option.disabled) {
        setActiveIndex(index);
        return;
      }
    }
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const active = filtered[activeIndex]?.option;
      if (active && !active.disabled) choose(active.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }

  const active = filtered[activeIndex];

  return (
    <div
      ref={rootRef}
      className="w-full"
      onBlur={(event) => {
        if (
          open &&
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget as Node)
        ) {
          close();
        }
      }}
    >
      <button
        ref={triggerRef}
        id={fieldId}
        type="button"
        disabled={disabled}
        className={`${SELECT_CLASS} flex w-full items-center justify-between gap-2 text-left disabled:opacity-60`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${selected?.label ?? emptyLabel}`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!open) openList();
          }
        }}
      >
        <span className={`truncate ${selected ? '' : 'text-muted'}`}>
          {selected?.label ?? emptyLabel}
        </span>
        <span className="shrink-0 text-xs text-muted" aria-hidden>
          {open ? '▲' : '▼'}
        </span>
      </button>

      {open && !disabled ? (
        <div className="mt-1 rounded border border-border bg-background p-2">
          <Input
            autoFocus
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
            aria-label={`Search ${label}`}
            value={search}
            onChange={(event) => {
              const next = event.target.value;
              setSearch(next);
              const results = filterInventorySearchOptions(indexed, next);
              setActiveIndex(
                next.trim() ? results.findIndex((result) => !result.option.disabled) : -1,
              );
            }}
            onKeyDown={onSearchKeyDown}
            placeholder={searchPlaceholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          <ul
            ref={listRef}
            id={listId}
            className="mt-2 max-h-64 overflow-y-auto overscroll-contain rounded border border-border bg-background"
            role="listbox"
            aria-label={label}
          >
            {filtered.map(({ option, matchedTerm }, index) => {
              const isSelected = option.value === value;
              return (
                <li key={option.value} role="presentation">
                  <button
                    id={`${listId}-${index}`}
                    data-index={index}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    disabled={option.disabled}
                    aria-selected={isSelected}
                    className={`flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 ${
                      isSelected ? 'bg-surface font-medium' : ''
                    } ${index === activeIndex ? 'bg-surface ring-1 ring-inset ring-border' : ''}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option.value)}
                  >
                    <span className="min-w-0 break-words">
                      <span className="block">{option.label}</span>
                      {matchedTerm ? (
                        <span className="mt-0.5 block text-xs font-normal text-muted">
                          Matches: {matchedTerm}
                        </span>
                      ) : null}
                    </span>
                    {option.disabled ? (
                      <span className="shrink-0 text-xs text-muted">Already selected</span>
                    ) : isSelected ? (
                      <span className="shrink-0" aria-hidden>
                        ✓
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
            {!filtered.length ? (
              <li className="px-3 py-3 text-sm text-muted" role="presentation">
                {options.length
                  ? 'No matches. Try part of the name, a short name, or a size.'
                  : 'No items available.'}
              </li>
            ) : null}
          </ul>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
            <p aria-live="polite">
              {filtered.length} of {options.length} {options.length === 1 ? 'item' : 'items'}
              {search.trim() ? ' matching' : ''}
            </p>
            {value ? (
              <button
                type="button"
                className="underline-offset-2 hover:underline"
                onClick={() => choose('')}
              >
                Clear selection
              </button>
            ) : null}
          </div>
          {onNotFound ? (
            <button
              type="button"
              className="mt-2 w-full rounded border border-border px-3 py-2 text-left text-sm hover:bg-surface"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                close();
                onNotFound();
              }}
            >
              {notFoundLabel ?? 'Not found? Add item'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
