import Link from "next/link";

import {
  getDefaultMediaDriveFolderId,
  getDefaultVideoDriveFolderId,
} from "@/lib/drive-folder-import";
import { requireAdmin } from "@/lib/admin-session";

import MetadataSyncPanel from "./sync-panel";

export const dynamic = "force-dynamic";

export default async function MetadataAdminPage() {
  await requireAdmin();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="flex justify-end">
        <Link
          href="/admin/timings"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Track timings
        </Link>
      </div>

      <MetadataSyncPanel
        defaultFolderId={getDefaultMediaDriveFolderId()}
        defaultVideoFolderId={getDefaultVideoDriveFolderId()}
      />
    </div>
  );
}
