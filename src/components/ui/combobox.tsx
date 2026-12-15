import { Check, ChevronDown } from "lucide-react";
import * as React from "react";

import { IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  OptionGlyph,
  type SelectOption,
  type SelectOptionGroup,
  normaliseOptions,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface ComboboxProps {
  options?: (string | SelectOption)[];
  /** Instead of `options`: labelled groups with a rule between them. */
  groups?: SelectOptionGroup[];
  value?: string;
  defaultValue?: string;
  /** Called with the picked value, or "" when a second Escape clears it. */
  onValueChange?: (value: string) => void;
  /** Say what to look for: "Search services". */
  placeholder?: string;
  /** The line shown when nothing matches. */
  emptyText?: string | ((query: string) => string);
  /** Mono value and options, for ids and service names. */
  mono?: boolean;
  /** `sm` (28px) in toolbars and compact rows. */
  size?: "md" | "sm";
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  /** Goes on the wrapper. */
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
}

// Mirrors select.tsx's CONTENT and ITEM, positioned under the input instead
// of in a Radix portal.
const CONTENT =
  "absolute left-0 top-full mt-1 z-popover min-w-full max-w-[min(420px,90vw)] max-h-[320px] overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-popover";

const ITEM =
  "relative flex min-h-8 cursor-pointer select-none items-start gap-2 rounded-sm py-1.5 pl-2 pr-8 text-body text-foreground";

// text-current, not text-inherit: the theme sets its own palette, which has
// no `inherit` key; currentColor resolves to the parent's colour all the same.
const MARK = "bg-transparent text-current font-semibold underline underline-offset-2";

function matches(option: SelectOption, query: string) {
  return !query || option.label.toLowerCase().includes(query.toLowerCase());
}

/** The next enabled index after `from` in `step` direction, wrapping. */
function nextEnabled(flat: SelectOption[], from: number, step: 1 | -1): number {
  if (!flat.length) return -1;
  let i = from;
  for (let n = 0; n < flat.length; n += 1) {
    i = (i + step + flat.length) % flat.length;
    if (!flat[i]?.disabled) return i;
  }
  return -1;
}

function highlight(label: string, query: string): React.ReactNode {
  if (!query) return label;
  const at = label.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return label;
  return (
    <>
      {label.slice(0, at)}
      <mark className={MARK}>{label.slice(at, at + query.length)}</mark>
      {label.slice(at + query.length)}
    </>
  );
}

/**
 * A text field that filters a long list as you type and picks one option
 * (Combobox README): a WAI-ARIA 1.2 combobox with a listbox popup, styled
 * with the Select tokens. Matches anywhere in the label, case-insensitively.
 */
const Combobox = React.forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      options,
      groups,
      value,
      defaultValue,
      onValueChange,
      placeholder = "Search…",
      emptyText = (q: string) => `No matches for “${q}”`,
      mono = false,
      size = "md",
      invalid,
      disabled,
      id,
      className,
      "aria-invalid": ariaInvalid,
      ...aria
    },
    ref,
  ) => {
    const sections = React.useMemo(() => normaliseOptions(options, groups), [options, groups]);
    const all = React.useMemo(() => sections.flatMap((s) => s.options), [sections]);

    const controlled = value !== undefined;
    const [inner, setInner] = React.useState(defaultValue ?? "");
    const current = controlled ? value : inner;
    const selected = all.find((o) => o.value === current);

    const [text, setText] = React.useState(selected?.label ?? "");
    const [filtering, setFiltering] = React.useState(false);
    const [open, setOpen] = React.useState(false);
    const [hi, setHi] = React.useState(-1);

    const query = filtering ? text.trim() : "";
    const shown = React.useMemo(
      () => sections.map((s) => ({ ...s, options: s.options.filter((o) => matches(o, query)) })),
      [sections, query],
    );
    const flat = React.useMemo(() => shown.flatMap((s) => s.options), [shown]);

    const autoId = React.useId();
    const listId = `${id ?? autoId}-list`;
    const optionId = (i: number) => `${listId}-o${i}`;

    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const setValue = (next: string) => {
      if (!controlled) setInner(next);
      onValueChange?.(next);
    };

    // Show the chosen label when the value changes from outside, unless the
    // operator is typing.
    const selectedLabel = selected?.label ?? "";
    // biome-ignore lint/correctness/useExhaustiveDependencies: only a new value or label resets the text, not each keystroke
    React.useEffect(() => {
      if (!filtering) setText(selectedLabel);
    }, [selectedLabel]);

    const close = React.useCallback(() => {
      setOpen(false);
      setFiltering(false);
      setHi(-1);
      setText(selectedLabel);
    }, [selectedLabel]);

    React.useEffect(() => {
      if (!open) return;
      const onPointerDown = (event: PointerEvent) => {
        if (rootRef.current && !rootRef.current.contains(event.target as Node)) close();
      };
      document.addEventListener("pointerdown", onPointerDown);
      return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open, close]);

    React.useEffect(() => {
      if (!open || hi < 0) return;
      document.getElementById(`${listId}-o${hi}`)?.scrollIntoView({ block: "nearest" });
    }, [open, hi, listId]);

    const openAll = () => {
      setFiltering(false);
      setOpen(true);
      const at = all.findIndex((o) => o.value === current && !o.disabled);
      setHi(at >= 0 ? at : nextEnabled(all, -1, 1));
    };

    const pick = (option: SelectOption) => {
      setValue(option.value);
      setText(option.label);
      setFiltering(false);
      setOpen(false);
      setHi(-1);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          if (!open) openAll();
          else setHi(nextEnabled(flat, hi, 1));
          break;
        case "ArrowUp":
          event.preventDefault();
          if (open) setHi(nextEnabled(flat, hi < 0 ? 0 : hi, -1));
          break;
        case "Enter":
          if (open && hi >= 0 && flat[hi] && !flat[hi].disabled) {
            event.preventDefault();
            pick(flat[hi]);
          }
          break;
        case "Escape":
          if (open) {
            event.preventDefault();
            close();
          } else if (text || current) {
            event.preventDefault();
            setText("");
            setValue("");
          }
          break;
        case "Tab":
          // Close and let focus move on.
          if (open) close();
          break;
      }
    };

    const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setText(next);
      setFiltering(true);
      setOpen(true);
      const q = next.trim();
      const firstMatches = sections.flatMap((s) => s.options).filter((o) => matches(o, q));
      setHi(nextEnabled(firstMatches, -1, 1));
    };

    const sm = size === "sm";
    const empty = typeof emptyText === "function" ? emptyText(text.trim()) : emptyText;
    let index = -1;

    return (
      <div ref={rootRef} className={cn("relative w-full", className)}>
        <Input
          ref={setRefs}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && hi >= 0 && flat[hi] ? optionId(hi) : undefined}
          invalid={invalid || ariaInvalid ? true : undefined}
          {...aria}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          size={size}
          mono={mono}
          className="pr-9"
          onChange={onChange}
          onKeyDown={onKeyDown}
          onClick={() => {
            if (!open) openAll();
          }}
        />
        <IconButton
          icon={ChevronDown}
          label={open ? "Close list" : "Show all"}
          size="xs"
          tooltip={false}
          tabIndex={-1}
          disabled={disabled}
          className={cn(
            "absolute top-1/2 -translate-y-1/2 text-muted-foreground max-nav:min-h-0 max-nav:min-w-0",
            sm ? "right-0.5" : "right-1",
            open && "[&_svg]:rotate-180",
          )}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (open) close();
            else openAll();
            inputRef.current?.focus();
          }}
        />
        {open ? (
          <div id={listId} role={flat.length ? "listbox" : undefined} className={CONTENT}>
            {flat.length === 0 ? (
              <output className="block px-2 py-1.5 text-small text-muted-foreground">
                {empty}
              </output>
            ) : (
              shown
                .filter((section) => section.options.length > 0)
                .map((section, si) => {
                  const items = section.options.map((option) => {
                    index += 1;
                    const i = index;
                    const isSelected = option.value === current;
                    const isHighlighted = i === hi;
                    return (
                      // The keyboard path runs on the input via aria-activedescendant.
                      // biome-ignore lint/a11y/useFocusableInteractive: focus stays on the input
                      // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled on the input
                      <div
                        key={option.value}
                        id={optionId(i)}
                        // biome-ignore lint/a11y/useSemanticElements: a native option element cannot hold a description and a check
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        data-value={option.value}
                        data-highlighted={isHighlighted ? "" : undefined}
                        className={cn(
                          ITEM,
                          isHighlighted && "bg-accent text-accent-foreground",
                          isSelected && "font-medium",
                          option.disabled && "cursor-not-allowed opacity-50",
                        )}
                        onPointerMove={() => {
                          if (!option.disabled && hi !== i) setHi(i);
                        }}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          if (!option.disabled) pick(option);
                        }}
                      >
                        <OptionGlyph icon={option.icon} />
                        <span className="grid min-w-0 gap-0.5">
                          <span
                            className={cn((mono || option.mono) && "font-mono text-mono-value")}
                          >
                            {highlight(option.label, query)}
                          </span>
                          {option.description ? (
                            <span className="text-small font-normal text-muted-foreground">
                              {option.description}
                            </span>
                          ) : null}
                        </span>
                        {isSelected ? (
                          <Check
                            aria-hidden="true"
                            className="absolute right-2 top-2 size-4 text-primary"
                          />
                        ) : null}
                      </div>
                    );
                  });
                  if (section.label == null)
                    return <React.Fragment key="all">{items}</React.Fragment>;
                  const labelId = `${listId}-g${si}`;
                  return (
                    <div
                      key={section.label}
                      // biome-ignore lint/a11y/useSemanticElements: a listbox group, not a form fieldset
                      role="group"
                      aria-labelledby={labelId}
                      className={cn(si > 0 && "mt-1 border-t border-border pt-1")}
                    >
                      <div
                        id={labelId}
                        className="px-2 pb-1 pt-2 font-mono text-mono-label uppercase text-muted-foreground"
                      >
                        {section.label}
                      </div>
                      {items}
                    </div>
                  );
                })
            )}
          </div>
        ) : null}
      </div>
    );
  },
);
Combobox.displayName = "Combobox";

export { Combobox };
