import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
export function Button({
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  return (
    <button
      {...props}
      className={`rounded-xl px-6 py-3 text-sm font-semibold shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-50 ${variant === "secondary" ? "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50" : "bg-teal-600 text-white hover:bg-teal-700"}`}
    />
  );
}
export function Card({ children }: { children: ReactNode }) {
  return <section className="rounded-xl bg-white p-4 shadow-sm space-y-4">{children}</section>;
}
export function Input({
  label,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return (
    <label className="block space-y-2 text-sm font-medium text-gray-700" htmlFor={id}>
      <span>{label}</span>
      <input
        {...props}
        id={id}
        className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 transition-colors focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-50"
      />
    </label>
  );
}
export { Modal } from "./Modal";
export function VaccinationProgress({ value }: { value: number }) {
  return (
    <progress
      aria-label="Progres pencatatan"
      className="h-4 w-full accent-teal-600"
      max={100}
      value={value}
    />
  );
}
