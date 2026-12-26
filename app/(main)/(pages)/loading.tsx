// shown the moment a link is clicked, while the next page's data is fetched
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex animate-pulse flex-col gap-4 p-6 motion-reduce:animate-none">
      <div className="h-8 w-48 rounded-lg bg-accent" />
      <div className="h-24 rounded-xl border bg-card" />
      <div className="h-24 rounded-xl border bg-card" />
    </div>
  );
}
