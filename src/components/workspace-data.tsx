"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type SnapshotStore = Map<string, unknown>;
const WorkspaceDataContext = createContext<SnapshotStore | null>(null);

// Only completed server responses are shared. Forms remain local to each page.
function WorkspaceSnapshotScope({ children }: { children: ReactNode }) {
  const [snapshots] = useState<SnapshotStore>(() => new Map());

  return (
    <WorkspaceDataContext.Provider value={snapshots}>
      {children}
    </WorkspaceDataContext.Provider>
  );
}

export function WorkspaceDataProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Owner sign-in shares its role layout, but must discard the prior session.
  return (
    <WorkspaceSnapshotScope
      key={pathname === "/owner/sign-in" ? "sign-in" : "workspace"}
    >
      {children}
    </WorkspaceSnapshotScope>
  );
}

export function useWorkspaceData<T extends object>(key: string) {
  const snapshots = useContext(WorkspaceDataContext);
  if (!snapshots) throw new Error("WorkspaceDataProvider is required.");

  return {
    snapshot: snapshots.get(key) as T | undefined,
    saveSnapshot: (data: Partial<T>) =>
      snapshots.set(key, { ...(snapshots.get(key) as T | undefined), ...data }),
  };
}
