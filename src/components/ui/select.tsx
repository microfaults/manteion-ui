import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  /** A second line under the label, in the list only. */
  description?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  /** Mono label, for ids and service names. */
  mono?: boolean;
}

export interface SelectOptionGroup {
  label: string;
  options: (string | SelectOption)[];
}

export interface SelectProps {
  options?: (string | SelectOption)[];
  /** Instead of `options`: labelled groups with a rule between them. */
  groups?: SelectOptionGroup[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Event-like change handler, so call sites written for a native select
   *  keep working (IMPLEMENTATION §7). */
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  /** Say what to choose: "Select service…". */
  placeholder?: string;
  /** `sm` (28px) in toolbars and compact rows. */
  size?: "md" | "sm";
  /** Mono value and options, for ids and service names. */
  mono?: boolean;
  leadingIcon?: LucideIcon;
  invalid?: boolean;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  id?: string;
  /** Goes on the trigger. */
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
}

/** Strings become `{ value, label }`; `groups` win over `options`. */
export function normaliseOptions(
  options?: (string | SelectOption)[],
  groups?: SelectOptionGroup[],
): { label: string | null; options: SelectOption[] }[] {
  const norm = (list: (string | SelectOption)[]) =>
    list.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  if (groups) return groups.map((g) => ({ label: g.label, options: norm(g.options) }));
  return [{ label: null, options: norm(options ?? []) }];
}

// Radix Select reads "" as "no value, show the placeholder". An option whose
// value really is "" (the wizard's "zeus default") maps to this inside.
const EMPTY = "__select-empty__";

const TABBABLE =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/** Whether the browser would stop on `el` when tabbing. */
function isTabStop(el: HTMLElement): boolean {
  if (el.tabIndex < 0 || (el as HTMLButtonElement).disabled) return false;
  if (el.getAttribute("type") === "hidden" || el.closest("[hidden],[inert]")) return false;
  // Inside a closed <details>, only its own <summary> can take focus.
  const details = el.closest("details");
  if (details && !details.open && el.closest("summary")?.parentElement !== details) return false;
  // Hidden by CSS (display or visibility). jsdom has no checkVisibility.
  if (typeof el.checkVisibility === "function" && !el.checkVisibility({ visibilityProperty: true }))
    return false;
  return true;
}

/** The next (or previous) tabbable element after `from`, inside the nearest
 *  dialog or else the document. */
function nextTabbable(from: HTMLElement, direction: 1 | -1): HTMLElement | null {
  const scope =
    from.closest<HTMLElement>('[role="dialog"],[role="alertdialog"]') ?? from.ownerDocument.body;
  const all = Array.from(scope.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el === from || isTabStop(el),
  );
  const index = all.indexOf(from);
  if (index === -1) return null;
  return all[index + direction] ?? null;
}

/** An option's leading icon, decorative. */
export function OptionGlyph({ icon: Icon }: { icon?: LucideIcon }) {
  return Icon ? (
    <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
  ) : null;
}

const TRIGGER =
  "group flex w-full items-center gap-2 rounded-md border border-input bg-background text-left text-body text-foreground transition-colors duration-fast ease-standard hover:border-muted-foreground focus-visible:outline-offset-1 data-[state=open]:border-ring aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50";

const CONTENT =
  "relative z-popover min-w-[var(--radix-select-trigger-width)] max-w-[min(420px,90vw)] max-h-[min(320px,var(--radix-select-content-available-height))] overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-popover animate-in fade-in-0 slide-in-from-bottom-1 duration-base ease-out";

const ITEM =
  "relative flex min-h-8 cursor-pointer select-none items-start gap-2 rounded-sm py-1.5 pl-2 pr-8 text-body text-foreground outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[state=checked]:font-medium data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";

/**
 * The one option list (Select README): a Radix select-only combobox with a
 * styled list, a check on the chosen option, optional second lines and
 * groups. Every option carries `data-value` with its value.
 */
const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      options,
      groups,
      value,
      defaultValue,
      onValueChange,
      onChange,
      placeholder = "Select…",
      size = "md",
      mono = false,
      leadingIcon: Lead,
      invalid,
      disabled,
      name,
      required,
      id,
      className,
      "aria-invalid": ariaInvalid,
      ...aria
    },
    ref,
  ) => {
    const sections = normaliseOptions(options, groups);
    const hasEmptyOption = sections.some((s) => s.options.some((o) => o.value === ""));
    const toInner = (v: string | undefined) =>
      v === undefined ? undefined : v === "" && hasEmptyOption ? EMPTY : v;

    const [open, setOpen] = React.useState(false);
    const triggerRef = React.useRef<HTMLButtonElement | null>(null);
    const tabTarget = React.useRef<HTMLElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const handleValueChange = (inner: string) => {
      const next = inner === EMPTY ? "" : inner;
      onValueChange?.(next);
      onChange?.({ target: { value: next, name } });
    };

    const sm = size === "sm";
    return (
      <SelectPrimitive.Root
        value={toInner(value)}
        defaultValue={toInner(defaultValue)}
        onValueChange={handleValueChange}
        open={open}
        onOpenChange={setOpen}
        disabled={disabled}
        name={name}
        required={required}
      >
        <SelectPrimitive.Trigger
          ref={setRefs}
          id={id}
          aria-invalid={invalid || ariaInvalid ? true : undefined}
          {...aria}
          className={cn(
            TRIGGER,
            sm ? "h-control-sm pl-2 pr-1.5" : "h-control-md pl-3 pr-2",
            className,
          )}
        >
          {Lead ? (
            <Lead aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          ) : null}
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              mono && "font-mono text-mono-value text-mono",
              "group-data-[placeholder]:font-sans group-data-[placeholder]:text-body group-data-[placeholder]:text-muted-foreground",
            )}
          >
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-fast ease-standard group-data-[state=open]:rotate-180"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className={CONTENT}
            onKeyDown={(event) => {
              // Select README: Tab closes the list and moves on. Radix keeps
              // focus in the list, so close it and move from the trigger.
              if (event.key !== "Tab") return;
              event.preventDefault();
              tabTarget.current = triggerRef.current
                ? nextTabbable(triggerRef.current, event.shiftKey ? -1 : 1)
                : null;
              setOpen(false);
            }}
            onCloseAutoFocus={(event) => {
              const target = tabTarget.current;
              tabTarget.current = null;
              if (target) {
                event.preventDefault();
                target.focus();
              }
            }}
          >
            <SelectPrimitive.Viewport className="p-1">
              {sections.map((section, i) => {
                const items = section.options.map((option) => (
                  <SelectPrimitive.Item
                    key={option.value}
                    value={option.value === "" ? EMPTY : option.value}
                    disabled={option.disabled}
                    data-value={option.value}
                    className={ITEM}
                  >
                    <OptionGlyph icon={option.icon} />
                    <span className="grid min-w-0 gap-0.5">
                      <SelectPrimitive.ItemText>
                        <span className={cn((mono || option.mono) && "font-mono text-mono-value")}>
                          {option.label}
                        </span>
                      </SelectPrimitive.ItemText>
                      {option.description ? (
                        <span className="text-small font-normal text-muted-foreground">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    <SelectPrimitive.ItemIndicator className="absolute right-2 top-2 inline-flex">
                      <Check aria-hidden="true" className="size-4 text-primary" />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ));
                if (section.label == null)
                  return <React.Fragment key="all">{items}</React.Fragment>;
                return (
                  <SelectPrimitive.Group
                    key={section.label}
                    className={cn(i > 0 && "mt-1 border-t border-border pt-1")}
                  >
                    <SelectPrimitive.Label className="px-2 pb-1 pt-2 font-mono text-mono-label uppercase text-muted-foreground">
                      {section.label}
                    </SelectPrimitive.Label>
                    {items}
                  </SelectPrimitive.Group>
                );
              })}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    );
  },
);
Select.displayName = "Select";

export { Select };
