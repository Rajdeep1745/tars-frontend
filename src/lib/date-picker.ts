import type { MouseEvent } from "react";

export function openDatePickerOnClick(event: MouseEvent<HTMLInputElement>) {
  const input = event.currentTarget;

  if (!input.disabled && !input.readOnly) {
    input.showPicker?.();
  }
}
