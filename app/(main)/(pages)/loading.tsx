// shown the moment a link is clicked, while the next page's data is fetched
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto flex w-full max-w-5xl animate-pulse flex-col gap-4 p-4 motion-reduce:animate-none md:p-6">
      <div className="flex flex-col gap-2">
        <div className="h-7 w-40 rounded-lg bg-accent" />
        <div className="h-4 w-64 max-w-full rounded bg-accent" />
      </div>
      <div className="h-24 rounded-xl border bg-card" />
      <div className="h-24 rounded-xl border bg-card" />
    </div>
  );
}
