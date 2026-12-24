"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";

const buttonVariants = {
  primary: "bg-foreground text-white hover:bg-accent",
  secondary: "border border-border bg-surface hover:bg-accent-soft",
  record: "bg-record text-white hover:brightness-90",
  ghost: "text-muted hover:bg-accent-soft hover:text-foreground",
};

export function Button({
  variant = "secondary",
  className,
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: keyof typeof buttonVariants }) {
  return (
    <button
      type="button"
      className={clsx(
        "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap disabled:opacity-50",
        buttonVariants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({ label, className, ...props }: ComponentPropsWithoutRef<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        "grid size-8 flex-none place-items-center rounded-lg text-muted hover:bg-accent-soft hover:text-foreground disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

const inputClass = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal";

export function LabeledField({
  label,
  hint,
  action,
  children,
}: {
  label: string;
  hint?: string;
  action?: ReactNode;
  children: (props: { id: string; className: string; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {action}
      </div>
      {children({ id, className: inputClass, "aria-describedby": hint ? hintId : undefined })}
      {hint && (
        <p id={hintId} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A slider with its number beside it. `format` turns the value into what's shown. */
export function SliderInput({
  min,
  max,
  step = 1,
  value,
  format = String,
  onChange,
  id,
  label,
  describedBy,
}: {
  min: number;
  max: number;
  step?: number | "any";
  value: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
  id?: string;
  /** Needed when no visible label points to `id`. */
  label?: string;
  describedBy?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        aria-label={label}
        aria-describedby={describedBy}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="h-6 min-w-0 flex-1 accent-accent"
      />
      <span className="w-12 flex-none text-right text-sm tabular-nums">{format(value)}</span>
    </div>
  );
}

/** Modal built on the native dialog, which handles focus and Escape for us. */
export function Dialog({
  title,
  onClose,
  className,
  children,
}: {
  title: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose(); // the backdrop
      }}
      className={clsx("m-auto w-[calc(100%-2rem)] rounded-2xl bg-surface text-foreground", className)}
    >
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X aria-hidden className="size-5" />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
