export interface GoogleButtonProps {
  label: string;
  href?: string;
  className?: string;
}

export function GoogleButton({
  label,
  href = "/api/v1/auth/google",
  className = "",
}: GoogleButtonProps) {
  return (
    <a
      href={href}
      onClick={() => {
        try {
          localStorage.removeItem("accessToken");
        } catch {
          // Ignore storage restrictions
        }
      }}
      className={`inline-flex w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-ink shadow-sm transition-colors hover:border-teal-300 hover:bg-surface-warm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${className}`}
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.09 3.57-5.16 3.57-8.82Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
        />
      </svg>
      <span>{label}</span>
    </a>
  );
}
