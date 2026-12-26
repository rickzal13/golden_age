import { Blocks, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router";
import { useSelectedChild } from "../../components/layout/ChildContext";
import { EmptyState } from "../../components/ui/EmptyState";
import { CardSkeleton } from "../../components/ui/Skeleton";

export default function PlayEntry() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { selected, loading, error, retry } = useSelectedChild();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-8">
        <CardSkeleton lines={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-8">
        <EmptyState
          title={isId ? "Gagal memuat data anak." : "Unable to load children."}
          action={
            <button
              type="button"
              onClick={() => void retry()}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isId ? "Coba lagi" : "Retry"}
            </button>
          }
        />
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-8">
        <EmptyState
          icon={<Blocks className="h-6 w-6" />}
          title={isId ? "Tambahkan profil anak dulu" : "Add a child profile first"}
          description={
            isId
              ? "Ide bermain dan cerita akan disesuaikan otomatis dengan usia dan milestone anak."
              : "Daily play ideas and stories automatically adapt to your child's age and milestones."
          }
          action={
            <Link
              to="/children/new"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Child →
            </Link>
          }
        />
      </div>
    );
  }

  return <Navigate to={`/children/${selected.id}/play`} replace />;
}
