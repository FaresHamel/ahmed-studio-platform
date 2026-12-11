import type { ReactNode } from "react";

import { DashboardProvider } from "./DashboardProvider";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardProvider>
      <div className="flex min-h-dvh w-full">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="min-w-0 flex-1 px-3 py-3 sm:px-4">
            {children}
          </main>{" "}
        </div>
      </div>
    </DashboardProvider>
  );
}
