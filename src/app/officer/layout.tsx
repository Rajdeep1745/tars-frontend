import { WorkspaceDataProvider } from "@/components/workspace-data";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  return <WorkspaceDataProvider>{children}</WorkspaceDataProvider>;
}
