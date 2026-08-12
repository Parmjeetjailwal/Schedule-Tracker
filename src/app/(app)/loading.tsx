export default function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-[1600px] flex-col gap-3"
    >
      <span className="sr-only">Loading</span>

      <div className="flex items-center justify-between gap-3">
        <div className="h-9 w-48 rounded-[8px] bg-panel-alt" />
        <div className="h-8 w-56 rounded-[8px] bg-panel-alt" />
      </div>

      <div className="panel">
        <div className="h-11 border-b border-line bg-panel-alt" />
        <div className="grid grid-cols-2 gap-4 p-3 sm:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <div className="h-2.5 w-16 rounded-full bg-panel-alt" />
              <div className="h-6 w-20 rounded-[6px] bg-panel-alt" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <div className="panel xl:col-span-7">
          <div className="h-11 border-b border-line bg-panel-alt" />
          <div className="space-y-3 p-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="size-4 rounded-[6px] bg-panel-alt" />
                <div className="h-3 flex-1 rounded-full bg-panel-alt" />
                <div className="h-3 w-10 rounded-full bg-panel-alt" />
              </div>
            ))}
          </div>
        </div>
        <div className="panel xl:col-span-5">
          <div className="h-11 border-b border-line bg-panel-alt" />
          <div className="h-64 p-3">
            <div className="h-full w-full rounded-[8px] bg-panel-alt" />
          </div>
        </div>
      </div>
    </div>
  );
}
