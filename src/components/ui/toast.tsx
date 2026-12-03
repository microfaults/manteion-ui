import { CircleCheck, CircleX, Info, X } from "lucide-react";
import * as React from "react";

import { IconButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ToastKind = "success" | "info" | "error";

export interface ToastOptions {
  kind?: ToastKind;
  /** One line: "Run started". */
  title: React.ReactNode;
  /** Detail, ids in mono. */
  message?: React.ReactNode;
  /** One button: "View run". */
  action?: React.ReactNode;
}

interface ToastRecord extends ToastOptions {
  id: string;
  kind: ToastKind;
}

/** Success and info close after this long, unless hovered or focused. */
const AUTO_DISMISS_MS = 5000;
/** Newest on top; the oldest drops past this. */
const MAX_TOASTS = 3;

// A module-level store: toast() can be called from anywhere (mutation
// callbacks, event handlers) and the one <Toaster /> renders it.
let toasts: readonly ToastRecord[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

function emit(next: readonly ToastRecord[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => toasts;

/** Shows a toast and returns its id. */
function toast({ kind = "info", ...options }: ToastOptions): string {
  nextId += 1;
  const id = `toast-${nextId}`;
  emit([{ ...options, kind, id }, ...toasts].slice(0, MAX_TOASTS));
  return id;
}

function dismissToast(id: string) {
  if (toasts.some((t) => t.id === id)) emit(toasts.filter((t) => t.id !== id));
}

/** Empties the stack; for tests. */
function clearToasts() {
  emit([]);
}

const GLYPHS = {
  success: { icon: CircleCheck, tone: "text-status-healthy" },
  info: { icon: Info, tone: "text-muted-foreground" },
  error: { icon: CircleX, tone: "text-status-down" },
} as const;

export interface ToastProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "role">,
    ToastOptions {
  /** Shows the close button. */
  onDismiss?: () => void;
}

/** One toast, presentational. Use toast() and <Toaster /> to show one. */
const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ kind = "info", title, message, action, onDismiss, className, ...props }, ref) => {
    const { icon: Glyph, tone } = GLYPHS[kind];
    return (
      <div
        ref={ref}
        role={kind === "error" ? "alert" : "status"}
        className={cn(
          "pointer-events-auto grid w-[360px] max-w-[calc(100vw-32px)] grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 rounded-md border border-border bg-popover py-3 pl-3 pr-2 text-popover-foreground shadow-md",
          "animate-in fade-in-0 slide-in-from-bottom-1 duration-base ease-out",
          className,
        )}
        {...props}
      >
        <Glyph aria-hidden="true" className={cn("mt-0.5 size-4", tone)} />
        <div className="grid gap-0.5 pt-0.5">
          <div className="text-label">{title}</div>
          {message ? <div className="text-small text-muted-foreground">{message}</div> : null}
        </div>
        {onDismiss ? (
          <IconButton icon={X} label="Dismiss" size="xs" tooltip={false} onClick={onDismiss} />
        ) : (
          <span />
        )}
        {action ? <div className="col-start-2 mt-1 flex gap-3">{action}</div> : null}
      </div>
    );
  },
);
Toast.displayName = "Toast";

/** A toast in the stack: closes itself unless it is an error, and holds
 *  still while hovered or focused. */
function ToastItem({ record }: { record: ToastRecord }) {
  const { id, kind, ...options } = record;
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const remaining = React.useRef(AUTO_DISMISS_MS);
  const paused = hovered || focused;

  React.useEffect(() => {
    if (kind === "error" || paused) return;
    const started = Date.now();
    const timer = setTimeout(() => dismissToast(id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [id, kind, paused]);

  return (
    <Toast
      kind={kind}
      {...options}
      onDismiss={() => dismissToast(id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    />
  );
}

/** The toast region, mounted once at the app root. Focus never moves here. */
function Toaster() {
  const stack = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-toast grid gap-2"
    >
      {stack.map((record) => (
        <ToastItem key={record.id} record={record} />
      ))}
    </div>
  );
}

export { Toast, Toaster, clearToasts, dismissToast, toast };
