import { LensPortraits } from "@/components/admin/lens-portraits";
import { PendingMatches } from "@/components/admin/pending-matches";
import { SyncControls } from "@/components/admin/sync-controls";

export default function AdminHomePage() {
  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-10">
      <h1 className="text-3xl font-bold">Admin</h1>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-widest">
          Sync
        </h2>
        <SyncControls />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-widest">
          Pending matches
        </h2>
        <PendingMatches />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-widest">
          Lens portraits
        </h2>
        <LensPortraits />
      </section>
    </div>
  );
}
