function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">

      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-8">

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold">
            Abhivyakti
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Discover events and book your tickets.
          </p>
        </div>

        <button
          className="w-full rounded-lg border border-primary-border bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
        >
          Explore Events
        </button>

        <button
          className="w-full rounded-lg border border-border px-5 py-3 text-sm font-medium transition-colors hover:bg-accent-soft"
        >
          My Bookings
        </button>

      </div>

    </main>
  );
}

export default App;