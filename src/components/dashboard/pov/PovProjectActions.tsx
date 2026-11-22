"use client";

import { useState } from "react";

import {
  CalendarPlus,
  Check,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2
} from "lucide-react";

import { useAuthStore } from "@/store/auth.store";

import PovProjectActionModal, {
  type PovProjectAction
} from "./PovProjectActionModal";

import type { ProjectDetails } from "@/types/production-api";

interface PovProjectActionsProps {
  details: ProjectDetails;
  refreshing: boolean;
  onUpdated: () => Promise<boolean>;
}

interface SelectedAction {
  scope: string;
  action: PovProjectAction;
}

export default function PovProjectActions({
  details,
  refreshing,
  onUpdated
}: PovProjectActionsProps) {
  const accountId = useAuthStore((state) => state.user?.id);

  const isAdmin = useAuthStore((state) =>
    Boolean(state.user?.roles.includes("admin"))
  );

  const [selected, setSelected] = useState<SelectedAction | null>(null);

  const { project, progress } = details;

  const scope = JSON.stringify([project.id, accountId]);

  const activeAction = selected?.scope === scope ? selected.action : null;

  const blocked = refreshing || Boolean(activeAction);

  const canFinish = progress.total > 0 && progress.remaining === 0;

  function open(action: PovProjectAction) {
    if (blocked) return;

    setSelected({ scope, action });
  }

  if (!isAdmin || !accountId) return null;

  return (
    <>
      <div className="space-y-3">
        <div
          role="group"
          aria-label="Project actions"
          className="flex flex-wrap items-center gap-3"
        >
          {!project.finished && (
            <>
              <button
                type="button"
                disabled={blocked}
                onClick={() => open("edit")}
                className="dashboard-btn-secondary"
              >
                <Pencil size={14} aria-hidden="true" />
                Edit project
              </button>

              {project.paused ? (
                <button
                  type="button"
                  disabled={blocked}
                  onClick={() => open("resume")}
                  className="dashboard-btn-primary"
                >
                  <Play size={14} aria-hidden="true" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  disabled={blocked}
                  onClick={() => open("pause")}
                  className="dashboard-btn-secondary"
                >
                  <Pause size={14} aria-hidden="true" />
                  Pause
                </button>
              )}

              <button
                type="button"
                disabled={blocked}
                onClick={() => open("extend")}
                className="dashboard-btn-secondary"
              >
                <CalendarPlus size={14} aria-hidden="true" />
                Extend one day
              </button>

              <button
                type="button"
                disabled={blocked || !canFinish}
                onClick={() => open("finish")}
                className={
                  project.paused
                    ? "dashboard-btn-secondary"
                    : "dashboard-btn-primary"
                }
              >
                <Check size={14} aria-hidden="true" />
                Finish project
              </button>
            </>
          )}

          {project.finished && (
            <button
              type="button"
              disabled={blocked}
              onClick={() => open("reopen")}
              className="dashboard-btn-primary"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reopen project
            </button>
          )}

          <button
            type="button"
            disabled={blocked}
            onClick={() => open("delete")}
            className="dashboard-btn-secondary text-dashboard-red"
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete project
          </button>
        </div>

        {!project.finished && !canFinish && (
          <p className="text-xs leading-5 text-dashboard-muted">
            Finish becomes available when the project contains at least one
            material and every material is Done.
          </p>
        )}
      </div>

      {activeAction && (
        <PovProjectActionModal
          key={`${scope}-${activeAction}`}
          action={activeAction}
          details={details}
          refreshing={refreshing}
          onClose={() => setSelected(null)}
          onUpdated={onUpdated}
        />
      )}
    </>
  );
}
