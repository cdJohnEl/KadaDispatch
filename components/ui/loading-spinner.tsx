export function LoadingSpinner() {
  return (
    <div role="status" className="flex min-h-[70vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-primary" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
