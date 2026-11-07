export default function AdminForbiddenPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md space-y-3 rounded-2xl border border-border bg-card p-6 text-center shadow-xl">
        <h1 className="text-2xl font-semibold text-foreground">
          Access denied
        </h1>
        <p className="text-sm text-muted-foreground">
          This account is authenticated but is not authorized for
          administration.
        </p>
      </section>
    </main>
  );
}
