import AdminShell, { type AdminTask } from "@/components/admin/admin-shell";
import MetadataPanel from "@/components/admin/metadata-panel";
import TimingsPanel from "@/components/admin/timings-panel";
import { requireAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

const getSearchParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const task: AdminTask =
    getSearchParam(params.task) === "metadata" ? "metadata" : "timings";

  return (
    <AdminShell activeTask={task}>
      {task === "metadata" ? (
        <MetadataPanel />
      ) : (
        <TimingsPanel searchParams={params} />
      )}
    </AdminShell>
  );
}
