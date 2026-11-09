import MetadataSyncPanel from "@/components/admin/metadata-sync-panel";
import {
  getDefaultMediaDriveFolderId,
  getDefaultVideoDriveFolderId,
} from "@/lib/drive-folder-import";

export default function MetadataPanel() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Metadata sync
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Import new mixes from Google Drive and refresh their metadata.
        </p>
      </div>

      <MetadataSyncPanel
        defaultFolderId={getDefaultMediaDriveFolderId()}
        defaultVideoFolderId={getDefaultVideoDriveFolderId()}
      />
    </section>
  );
}
