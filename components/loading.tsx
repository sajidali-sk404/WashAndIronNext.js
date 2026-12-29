/** A quiet placeholder while a page loads. */
export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto w-full max-w-5xl animate-pulse space-y-4 p-4">
      <div className="h-9 w-48 rounded-full bg-line" />
      <div className="h-32 rounded-3xl bg-white" />
      <div className="h-32 rounded-3xl bg-white" />
    </div>
  );
}
