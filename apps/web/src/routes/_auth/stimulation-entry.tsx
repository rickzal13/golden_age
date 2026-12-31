import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router";
import { useSelectedChild } from "../../components/layout/ChildContext";

export default function StimulationEntry() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const state = useSelectedChild();

  if (state.loading) return <p className="p-8">{isId ? "Memuat data anak…" : "Loading children…"}</p>;
  if (state.error) {
    return (
      <button className="p-8 text-teal-700 hover:underline" type="button" onClick={() => void state.retry()}>
        {isId ? "Gagal memuat data anak. Coba lagi" : "Unable to load children. Retry"}
      </button>
    );
  }
  if (state.selected) return <Navigate replace to={`/children/${state.selected.id}/stimulation`} />;
  return (
    <div className="space-y-4 p-8">
      <h1 className="text-2xl font-semibold">
        {isId ? "Stimulasi Harian" : "Daily Stimulation"}
      </h1>
      <p className="text-ink-muted">
        {isId
          ? "Tambahkan anak untuk mulai rutinitas stimulasi sabar, fokus, dan regulasi emosi."
          : "Add a child to start daily patience, focus, and emotion-regulation routines."}
      </p>
      <Link to="/children/new" className="font-semibold text-teal-700 hover:underline">
        {isId ? "Tambah Anak →" : "Add Child →"}
      </Link>
    </div>
  );
}
