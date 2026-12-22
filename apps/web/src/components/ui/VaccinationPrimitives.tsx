export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "./Button";
export { Card, type CardProps } from "./Card";
export { Input, type InputProps } from "./Input";
export { Modal } from "./Modal";
import { ProgressBar } from "./ProgressBar";

/** Backward-compatible progress bar wrapper for existing pages. */
export function VaccinationProgress({ value }: { value: number }) {
  return <ProgressBar value={value} label="Recording progress" tone="teal" />;
}
