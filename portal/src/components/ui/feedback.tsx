"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RiCloseLine, RiErrorWarningLine } from "@remixicon/react";
import { Button } from "./button";

/**
 * The portal's own confirm box, text prompt and error message, in place of the browser's
 * confirm(), prompt() and alert(). Call the functions from anywhere in client code; <FeedbackHost />
 * (mounted once in the root layout) draws them in the portal's style.
 */

type ConfirmOptions = {
  title: string;
  body?: string;
  confirmLabel?: string;
  /** Red confirm button, and Cancel takes focus so Enter does not destroy anything by accident. */
  destructive?: boolean;
};

type AskOptions = {
  title: string;
  label: string;
  defaultValue?: string;
  confirmLabel?: string;
  hint?: string;
};

type Request =
  | ({ kind: "confirm"; resolve: (ok: boolean) => void } & ConfirmOptions)
  | ({ kind: "ask"; resolve: (value: string | null) => void } & AskOptions);

type Toast = { id: number; message: string };

let request: Request | null = null;
let toasts: Toast[] = [];
let nextToast = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Ask a yes/no question. Resolves true only if they press the confirm button. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (request) settle(null);
    request = { kind: "confirm", resolve, ...options };
    emit();
  });
}

/** Ask for one line of text. Resolves null if they cancel. */
export function askText(options: AskOptions): Promise<string | null> {
  return new Promise((resolve) => {
    if (request) settle(null);
    request = { kind: "ask", resolve, ...options };
    emit();
  });
}

/** Show an error in the corner of the screen. It goes away by itself after a few seconds. */
export function showError(message: string) {
  const id = nextToast++;
  toasts = [...toasts, { id, message }];
  emit();
  setTimeout(() => dismiss(id), 6000);
}

function dismiss(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

function settle(value: boolean | string | null) {
  const current = request;
  request = null;
  emit();
  if (!current) return;
  if (current.kind === "confirm") current.resolve(value === true);
  else current.resolve(typeof value === "string" ? value : null);
}

export function FeedbackHost() {
  const current = useSyncExternalStore(subscribe, () => request, () => null);
  const list = useSyncExternalStore(subscribe, () => toasts, () => toasts);

  return (
    <>
      {current ? <RequestDialog key={current.title + current.kind} request={current} /> : null}

      <div
        aria-live="assertive"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:w-96"
      >
        {list.map((toast) => (
          <div
            key={toast.id}
            role="alert"
            className="bg-card border-error-border shadow-pop pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border px-3.5 py-3 text-body"
          >
            <RiErrorWarningLine size={18} aria-hidden className="text-error-text mt-px shrink-0" />
            <p className="text-primary min-w-0 flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss"
              className="text-muted hover:text-primary hover:bg-raised -m-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md"
            >
              <RiCloseLine size={16} aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

function RequestDialog({ request }: { request: Request }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(request.kind === "ask" ? (request.defaultValue ?? "") : "");
  const destructive = request.kind === "confirm" && request.destructive;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Remember what had focus (a delete button, a toolbar), and give it back when this closes.
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    if (request.kind === "ask") inputRef.current?.select();
    else if (destructive) cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      opener?.focus?.();
    };
  }, [request.kind, destructive]);

  return (
    <dialog
      ref={ref}
      // Escape: the browser closes the dialog; treat it as Cancel.
      onCancel={(event) => {
        event.preventDefault();
        settle(null);
      }}
      aria-labelledby="feedback-title"
      className="bg-card text-primary border-line m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border p-0 shadow-pop backdrop:bg-black/50"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          settle(request.kind === "ask" ? text.trim() : true);
        }}
      >
        <div className="flex flex-col gap-3 px-5 pt-5 pb-4">
          <h2 id="feedback-title" className="text-primary text-para font-semibold tracking-tight">
            {request.title}
          </h2>
          {request.kind === "confirm" && request.body ? (
            <p className="text-secondary text-body">{request.body}</p>
          ) : null}
          {request.kind === "ask" ? (
            <label className="flex flex-col gap-1.5">
              <span className="text-primary text-body font-medium">{request.label}</span>
              <input
                ref={inputRef}
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="border-line-input text-primary placeholder:text-muted bg-card focus:border-brand focus:ring-brand/20 h-9 rounded-md border px-3 text-body outline-none focus:ring-3"
              />
              {request.hint ? <span className="text-muted text-caption">{request.hint}</span> : null}
            </label>
          ) : null}
        </div>
        <footer className="border-line bg-app flex justify-end gap-2 rounded-b-xl border-t px-5 py-3">
          <Button ref={cancelRef} type="button" variant="secondary" onClick={() => settle(null)}>
            Cancel
          </Button>
          <Button type="submit" variant={destructive ? "destructive" : "primary"} autoFocus={!destructive && request.kind === "confirm"}>
            {request.confirmLabel ?? (request.kind === "ask" ? "Save" : "Confirm")}
          </Button>
        </footer>
      </form>
    </dialog>
  );
}
