import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * OrbitzSelect — reusable accessible replacement for native <select>.
 * Keeps the existing option children and onChange(event.target.value) contract.
 */
export default function OrbitzSelect({
  children,
  value,
  defaultValue,
  onChange,
  style,
  className = "",
  disabled = false,
  required = false,
  name,
  id,
  "aria-label": ariaLabel,
  title,
  placeholder,
  ...rest
}) {
  const options = useMemo(() => {
    const flattened = [];
    React.Children.toArray(children).forEach((child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === React.Fragment) {
        React.Children.toArray(child.props.children).forEach((nested) => {
          if (React.isValidElement(nested) && nested.type === "option") {
            flattened.push({ child: nested, group: "" });
          }
        });
        return;
      }
      if (child.type === "optgroup") {
        flattened.push({ groupLabel: child.props.label || "" });
        React.Children.toArray(child.props.children).forEach((nested) => {
          if (React.isValidElement(nested) && nested.type === "option") {
            flattened.push({ child: nested, group: child.props.label || "" });
          }
        });
      } else if (child.type === "option") {
        flattened.push({ child, group: "" });
      }
    });
    return flattened.map((entry, index) => entry.groupLabel !== undefined
      ? { key: `group-${index}`, groupLabel: entry.groupLabel }
      : ({
          key: entry.child.key ?? `option-${index}`,
          value: entry.child.props.value !== undefined ? String(entry.child.props.value) : String(entry.child.props.children ?? ""),
          label: entry.child.props.children,
          disabled: Boolean(entry.child.props.disabled),
          group: entry.group,
        }));
  }, [children]);

  const [internalValue, setInternalValue] = useState(
    String(defaultValue ?? value ?? "")
  );
  const selectedValue = value !== undefined ? String(value ?? "") : internalValue;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, options.findIndex((option) => option.value === selectedValue))
  );
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const menuRef = useRef(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const buttonRef = useRef(null);
  const typeaheadRef = useRef({ text: "", timer: null });

  const selectedIndex = options.findIndex((option) => option.value === selectedValue);

  // Close the popup whenever the selected value changes (including module navigation).
  const previousSelectedValueRef = useRef(selectedValue);
  useEffect(() => {
    if (previousSelectedValueRef.current !== selectedValue) {
      previousSelectedValueRef.current = selectedValue;
      setOpen(false);
    }
  }, [selectedValue]);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const displayLabel = selectedOption?.label ?? placeholder ?? "";

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Render the menu in document.body so parent stacking contexts and overflow
  // containers cannot cover or clip it. Reposition on page/ancestor scrolling.
  useEffect(() => {
    if (!open || !buttonRef.current) return undefined;
    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gap = 4;
      const maxHeight = Math.min(320, window.innerHeight * 0.55);
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;
      const placeAbove = spaceBelow < Math.min(180, maxHeight) && spaceAbove > spaceBelow;
      const height = Math.min(maxHeight, placeAbove ? spaceAbove : spaceBelow);
      const triggerWidth = Math.round(buttonRef.current?.getBoundingClientRect?.().width || rect.width);
      const left = Math.max(8, Math.min(Math.round(rect.left), window.innerWidth - triggerWidth - 8));
      setMenuPosition({
        left,
        top: placeAbove ? Math.max(8, rect.top - height - gap) : rect.bottom + gap,
        width: triggerWidth,
        maxHeight: Math.max(100, height),
      });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const active = listRef.current.querySelector(`[data-orbitz-index="${activeIndex}"]`);
    active?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeIndex]);

  const enabledIndexes = options
    .map((option, index) => (!option.groupLabel && !option.disabled ? index : -1))
    .filter((index) => index >= 0);

  const choose = (option) => {
    if (!option || option.disabled || option.groupLabel) return;
    if (value === undefined) setInternalValue(option.value);
    // Close immediately before notifying the parent. This is important for
    // selectors that navigate to another workspace during onChange.
    setOpen(false);
    onChange?.({ target: { value: option.value, name: name || "" }, currentTarget: { value: option.value, name: name || "" } });
    buttonRef.current?.focus();
  };

  const moveActive = (direction) => {
    if (!enabledIndexes.length) return;
    const currentPosition = enabledIndexes.indexOf(activeIndex);
    const nextPosition = currentPosition < 0
      ? (direction > 0 ? 0 : enabledIndexes.length - 1)
      : (currentPosition + direction + enabledIndexes.length) % enabledIndexes.length;
    setActiveIndex(enabledIndexes[nextPosition]);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : enabledIndexes[0] ?? 0);
      } else {
        moveActive(event.key === "ArrowDown" ? 1 : -1);
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : enabledIndexes[0] ?? 0);
      } else {
        choose(options[activeIndex]);
      }
    } else if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(enabledIndexes[0] ?? 0);
    } else if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(enabledIndexes[enabledIndexes.length - 1] ?? 0);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const nextText = (typeaheadRef.current.text + event.key).toLowerCase();
      typeaheadRef.current.text = nextText;
      const match = options.findIndex((option) => !option.disabled && String(option.label ?? "").toLowerCase().startsWith(nextText));
      if (match >= 0) {
        if (!open) setOpen(true);
        setActiveIndex(match);
      }
      clearTimeout(typeaheadRef.current.timer);
      typeaheadRef.current.timer = setTimeout(() => { typeaheadRef.current.text = ""; }, 650);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`orbitz-select ${className}`.trim()}
      style={{ ...style, padding: 0 }}
      data-disabled={disabled ? "true" : "false"}
    >
      {name ? <input type="hidden" name={name} value={selectedValue} /> : null}
      <button
        ref={buttonRef}
        id={id}
        type="button"
        className="orbitz-select__trigger"
        style={{ padding: style?.padding ?? "0 10px" }}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={title}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((wasOpen) => {
            if (!wasOpen) setActiveIndex(selectedIndex >= 0 ? selectedIndex : enabledIndexes[0] ?? 0);
            return !wasOpen;
          });
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="orbitz-select__value">{displayLabel || placeholder || "\u00a0"}</span>
        <span className={`orbitz-select__chevron${open ? " is-open" : ""}`} aria-hidden="true">▾</span>
      </button>
      {open && menuPosition && createPortal(
        <div
          className="orbitz-select__menu"
          role="listbox"
          ref={menuRef}
          style={{ position: "fixed", zIndex: 2147483000, left: menuPosition.left, top: menuPosition.top, width: `${menuPosition.width}px`, minWidth: `${menuPosition.width}px`, maxWidth: `${menuPosition.width}px`, boxSizing: "border-box", maxHeight: menuPosition.maxHeight }}
        >
          {options.map((option, index) => option.groupLabel !== undefined ? (
            <div key={option.key} className="orbitz-select__group-label">{option.groupLabel}</div>
          ) : (
            <div
              key={option.key}
              role="option"
              aria-selected={option.value === selectedValue}
              aria-disabled={option.disabled}
              data-orbitz-index={index}
              className={`orbitz-select__option${option.value === selectedValue ? " is-selected" : ""}${activeIndex === index ? " is-active" : ""}${option.disabled ? " is-disabled" : ""}`}
              onMouseEnter={() => !option.disabled && setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => { event.stopPropagation(); choose(option); }}
            >
              {option.label}
            </div>
          ))}
        </div>,
        document.body
      )}
      {required && !selectedValue ? <input tabIndex={-1} aria-hidden="true" required value="" readOnly className="orbitz-select__required-proxy" /> : null}
    </div>
  );
}
