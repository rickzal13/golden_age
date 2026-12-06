import { Link, Navigate } from "react-router";
import { useSelectedChild } from "../../components/layout/ChildContext";

export default function NutritionEntry() {
  const state = useSelectedChild();
  if (state.loading) return <p className="p-8">Loading children…</p>;
  if (state.error)
    return (
      <button className="p-8" type="button" onClick={() => void state.retry()}>
        Unable to load children. Retry
      </button>
    );
  if (state.selected) return <Navigate replace to={`/children/${state.selected.id}/nutrition`} />;
  return (
    <div className="space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Nutrition</h1>
      <p>Add a child to track daily feeding and MPASI records.</p>
      <Link to="/children/new" className="text-teal-700">
        Add Child →
      </Link>
    </div>
  );
}
