import { TriangleAlert } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface ConfirmDialogProps {
  open: boolean;
  /** The question with the object: "Delete rule-net-rst-0042?" */
  title: string;
  /** What happens. */
  description: string;
  /** A tinted block for consequences that reach further, with counts. */
  warning?: React.ReactNode;
  /** The verb again: "Delete rule", "Stop run". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Styles the confirm button as destructive (the default). */
  destructive?: boolean;
  /** The action the confirm started is in flight: the confirm button shows
   *  its loading state and ignores clicks. */
  pending?: boolean;
  /** Alias of `pending`, the design system's name. */
  busy?: boolean;
  /** Why the last attempt failed, shown inside the dialog; the confirm button stays enabled to retry. */
  error?: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}

/**
 * Asks before a destructive or far-reaching action: an `alertdialog`
 * labelled by its title and described by its description and warning. Focus
 * starts on Cancel; Escape, the close button and Cancel all dismiss it
 * without calling `onConfirm`.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  warning,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  destructive = true,
  pending = false,
  busy = false,
  error,
  onConfirm,
  onOpenChange,
}: ConfirmDialogProps) {
  const warningId = useId();
  const loading = pending || busy;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      role="alertdialog"
      size="sm"
      title={title}
      description={description}
      describedBy={warning ? warningId : undefined}
      initialFocus="[data-confirm-cancel]"
      footer={
        <>
          <Button variant="outline" data-confirm-cancel="" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "destructive" : "primary"}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {warning || error ? (
        <div className="grid gap-3">
          {warning ? (
            <div
              id={warningId}
              className="flex items-start gap-2 rounded-md bg-destructive-muted p-3 text-small text-foreground"
            >
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-destructive"
              />
              <div>{warning}</div>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="text-small text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
