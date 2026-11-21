import type { Child } from "@golden-age/shared";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { useAuthStore } from "../../features/auth/store";
import { getChildrenApi } from "../../features/children/api";

export interface ChildrenContextValue {
  children: Child[];
  selected: Child | undefined;
  select: (id: string) => void;
  loading: boolean;
  error: boolean;
  retry: () => void;
}

const Context = createContext<ChildrenContextValue | null>(null);

function useChildrenContext(): ChildrenContextValue {
  const location = useLocation();
  const userId = useAuthStore((state) => state.user?.id);
  const [chosen, setChosen] = useState("");
  const query = useQuery({
    queryKey: ["children", userId, location.pathname],
    queryFn: getChildrenApi,
    staleTime: 0,
  });
  const children = query.data?.data ?? [];
  const routeId = location.pathname.match(/^\/children\/([^/]+)/)?.[1];
  useEffect(() => {
    if (routeId && children.some((c) => c.id === routeId) && routeId !== chosen) setChosen(routeId);
  }, [routeId, children, chosen]);
  const selected =
    children.find((c) => c.id === routeId) ?? children.find((c) => c.id === chosen) ?? children[0];
  return {
    children,
    selected,
    select: setChosen,
    loading: query.isPending,
    error: query.isError,
    retry: query.refetch,
  };
}
export function ChildProvider({ children }: { children: ReactNode }) {
  const value = useChildrenContext();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSelectedChild(): ChildrenContextValue {
  const value = useContext(Context);
  if (!value) throw new Error("ChildProvider required");
  return value;
}
