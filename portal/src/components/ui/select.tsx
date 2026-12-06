"use client";

import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { RiArrowDownSLine, RiCheckLine } from "@remixicon/react";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string; disabled: boolean; group: string | null };

/** What a change handler receives: enough of a native change event for `event.target.value`. */
export type SelectChange = { target: { value: string; name: string } };

type SelectProps = {
  children: React.ReactNode;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (event: SelectChange) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  id?: string;
  title?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
};

function textOf(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Reads the same <option> and <optgroup> children a native select takes. */
function readOptions(children: React.ReactNode, group: string | null = null): Option[] {
  const options: Option[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; label?: string; children?: React.ReactNode }>(child)) return;
    if (child.type === "option") {
      const label = textOf(child.props.children);
      options.push({
        value: child.props.value === undefined ? label : String(child.props.value),
        label,
        disabled: Boolean(child.props.disabled),
        group,
      });
    } else if (child.type === "optgroup") {
      options.push(...readOptions(child.props.children, child.props.label ?? null));
    } else if (child.props.children !== undefined) {
      // Fragments and wrappers: look inside.
      options.push(...readOptions(child.props.children, group));
    }
  });
  return options;
}

/**
 * The portal's dropdown. A drop-in for <select>: same <option> children and props, and
 * `onChange(event)` with `event.target.value`. The menu is drawn in the portal's own style instead of
 * the operating system's. A real <select> stays underneath, hidden, so forms submit, validate
 * `required` and reset exactly as before.
 *
 * Keyboard: Enter, Space or the arrow keys open it; arrows, Home and End move; typing jumps to a
 * match; Enter or Space chooses; Escape or Tab closes. The menu sits in the browser's top layer, so a
 * dialog or a scrolling table never clips it.
 */
export function Select({
  children,
  name,
  value,
  defaultValue,
  onChange,
  disabled = false,
  required = false,
  className,
  id,
  title,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
}: SelectProps) {
  const options = readOptions(children);
  const firstValue = options.find((option) => !option.disabled)?.value ?? "";
  const [inner, setInner] = useState(defaultValue ?? firstValue);
  const current = value ?? inner;
  const selected = options.find((option) => option.value === current) ?? null;

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const nativeRef = useRef<HTMLSelectElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;

  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    setOpen(false);
    triggerRef.current?.focus();
    if (option.value === current) return;
    if (value === undefined) setInner(option.value);
    onChange?.({ target: { value: option.value, name: name ?? "" } });
  };

  const openMenu = (at?: number) => {
    if (disabled) return;
    const index = options.findIndex((option) => option.value === current);
    setActive(at ?? (index >= 0 ? index : options.findIndex((option) => !option.disabled)));
    setOpen(true);
  };

  /** The next choosable option from `from`, stepping by `step` and stopping at the ends. */
  const step = (from: number, by: 1 | -1) => {
    for (let index = from + by; index >= 0 && index < options.length; index += by) {
      if (!options[index].disabled) return index;
    }
    return from;
  };

  /** Like a native select: typing letters jumps to the first option that starts with them. */
  const typeahead = (key: string) => {
    const now = Date.now();
    typed.current.text = now - typed.current.at < 600 ? typed.current.text + key.toLowerCase() : key.toLowerCase();
    typed.current.at = now;
    return options.findIndex((option) => !option.disabled && option.label.toLowerCase().startsWith(typed.current.text));
  };

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;
    const box = trigger.getBoundingClientRect();
    const gap = 4;
    const margin = 8;
    menu.style.minWidth = `${Math.max(box.width, 160)}px`;
    const height = menu.offsetHeight;
    const width = menu.offsetWidth;
    const below = window.innerHeight - box.bottom - margin;
    const above = box.top - margin;
    const top = height > below && above > below ? Math.max(margin, box.top - gap - height) : box.bottom + gap;
    const left = Math.min(Math.max(margin, box.left), window.innerWidth - margin - width);
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
  }, []);

  // Show the menu in the top layer, then put it next to the trigger.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    if (open) {
      if (!menu.matches(":popover-open")) menu.showPopover();
      place();
    } else if (menu.matches(":popover-open")) {
      menu.hidePopover();
    }
  }, [open, place]);

  // A <label> around the select (or pointing at its id) does not name a combobox button for screen
  // readers the way it names a native select, so copy the label's own words onto it.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu || ariaLabel) return;
    const text = Array.from(trigger.labels ?? [])
      .map((label) => {
        const copy = label.cloneNode(true) as HTMLElement;
        copy.querySelectorAll("[data-select]").forEach((node) => node.remove());
        return copy.textContent?.replace(/\s+/g, " ").trim() ?? "";
      })
      .filter(Boolean)
      .join(" ");
    if (text) {
      trigger.setAttribute("aria-label", text);
      menu.setAttribute("aria-label", text);
    }
  }, [ariaLabel]);

  // While open: follow the trigger when the page scrolls or resizes, and close on a click elsewhere.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, place]);

  useEffect(() => {
    if (open && active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId only depends on the stable list id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  // A form reset puts an uncontrolled select back to where it started, as a native one would.
  useEffect(() => {
    const form = nativeRef.current?.form;
    if (!form || value !== undefined) return;
    const onReset = () => setInner(defaultValue ?? firstValue);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [value, defaultValue, firstValue]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const { key } = event;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        event.preventDefault();
        openMenu();
      } else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const match = typeahead(key);
        if (match >= 0) choose(match);
      }
      return;
    }

    if (key === "Escape") {
      // Inside a dialog, Escape closes the menu, not the dialog.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (key === "Tab") {
      setOpen(false);
    } else if (key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => step(index, 1));
    } else if (key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => step(index, -1));
    } else if (key === "Home") {
      event.preventDefault();
      setActive(step(-1, 1));
    } else if (key === "End") {
      event.preventDefault();
      setActive(step(options.length, -1));
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      choose(active);
    } else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const match = typeahead(key);
      if (match >= 0) setActive(match);
    }
  };

  const placeholder = !selected || selected.value === "";

  return (
    <span data-select="" className="relative inline-flex max-w-full min-w-0">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-required={required || undefined}
        title={title}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (!menuRef.current?.contains(event.relatedTarget as Node)) setOpen(false);
        }}
        className={cn(
          "inline-flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        <span className={cn("min-w-0 truncate", placeholder && "text-muted")}>{selected?.label ?? ""}</span>
        <RiArrowDownSLine
          size={16}
          aria-hidden
          className={cn("shrink-0 opacity-60 transition-transform", open && "rotate-180")}
        />
      </button>

      {/* The real select: what the form submits, validates and resets. Hidden from people and screen readers. */}
      <select
        ref={nativeRef}
        name={name}
        value={current}
        required={required}
        disabled={disabled}
        onChange={() => undefined}
        onFocus={() => triggerRef.current?.focus()}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>

      <ul
        ref={menuRef}
        id={listId}
        role="listbox"
        popover="manual"
        aria-label={ariaLabel}
        tabIndex={-1}
        // Keep focus on the trigger while choosing, so the keyboard keeps working.
        onMouseDown={(event) => event.preventDefault()}
        // The menu sits inside the field's <label>. Without this, a click in it bubbles to the label,
        // which clicks the trigger again and reopens the menu straight after choosing.
        onClick={(event) => event.preventDefault()}
        className="bg-card text-primary border-line shadow-pop fixed inset-auto m-0 max-h-72 overflow-y-auto rounded-lg border p-1 text-body"
      >
        {options.map((option, index) => {
          const isSelected = option.value === current;
          const startsGroup = option.group && option.group !== options[index - 1]?.group;
          return (
            <li key={`${option.group ?? ""}-${option.value}`} role="presentation">
              {startsGroup ? (
                <span className="text-muted block px-2 pt-2 pb-1 text-caption font-medium">{option.group}</span>
              ) : null}
              <span
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onMouseEnter={() => !option.disabled && setActive(index)}
                onClick={() => choose(index)}
                className={cn(
                  "flex min-h-8 pointer-coarse:min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 py-1 select-none",
                  index === active && "bg-raised",
                  isSelected ? "text-primary font-medium" : "text-secondary",
                  option.disabled && "text-muted cursor-not-allowed opacity-60",
                  option.value === "" && "text-muted",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {isSelected ? <RiCheckLine size={16} aria-hidden className="text-accent shrink-0" /> : null}
              </span>
            </li>
          );
        })}
      </ul>
    </span>
  );
}
