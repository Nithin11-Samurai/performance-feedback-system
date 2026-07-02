export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper-light px-4 dark:bg-paper-dark">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary-700 font-display text-base font-semibold text-white">
            PF
          </div>
          <span className="font-display text-2xl font-semibold text-primary-800 dark:text-primary-100">
            Performance
          </span>
        </div>
        <div className="card card-reviews">{children}</div>
      </div>
    </div>
  );
}
