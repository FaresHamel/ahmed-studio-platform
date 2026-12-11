"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRightLeft,
  Hash,
  MoreHorizontal,
  Trash2,
  UserRound,
  X
} from "lucide-react";

import type { TapeSummary } from "@/types/production-api";
import { avatarColor } from "@/lib/users/account-display";
import { supportsProduction } from "@/lib/individual/tape-workflow";

interface Props {
  tape: TapeSummary;
  color: string;
  canAssign: boolean;
  onAssign: (tape: TapeSummary) => void;
  onChangeStage: (tape: TapeSummary) => void;
  canDelete: boolean;
  onDelete: (tape: TapeSummary) => void;
  editable: boolean;
}

interface TapeActionsProps {
  materialId: string;
  canAssign: boolean;
  canChangeStage: boolean;
  onAssign: () => void;
  onChangeStage: () => void;
  canDelete: boolean;
  onDelete: () => void;
}

function TapeActions({
  materialId,
  canAssign,
  canChangeStage,
  canDelete,
  onAssign,
  onChangeStage,
  onDelete
}: TapeActionsProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus();

    function handleOutside(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function selectAction(action: () => void) {
    setOpen(false);
    triggerRef.current?.focus();
    action();
  }

  const actionClass =
    "flex w-full cursor-pointer items-center gap-2 rounded px-3 py-2 " +
    "text-left text-xs font-medium text-dashboard-text transition-colors " +
    "hover:bg-color-hove focus-visible:outline-2 " +
    "focus-visible:outline-dashboard-focus";

  return (
    <div
      ref={containerRef}
      className="relative shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        title="Material actions"
        aria-label={`Actions for ${materialId}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((previous) => !previous)}
        className="
          flex shrink-0 cursor-pointer items-center justify-center
          rounded p-1 text-dashboard-muted transition-colors
          hover:bg-color-hove hover:text-dashboard-text
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-dashboard-focus
        "
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={`Actions for ${materialId}`}
          className="
            absolute right-0 top-full z-20 mt-1 w-44
            rounded-[5px] border border-dashboard-border
            bg-dashboard-surface p-1 shadow-lg
          "
        >
          {canAssign && (
            <button
              type="button"
              onClick={() => selectAction(onAssign)}
              className={actionClass}
            >
              <UserRound
                size={14}
                aria-hidden="true"
                className="shrink-0 text-dashboard-blue"
              />
              Assign operator
            </button>
          )}

          {canChangeStage && (
            <button
              type="button"
              onClick={() => selectAction(onChangeStage)}
              className={actionClass}
            >
              <ArrowRightLeft
                size={14}
                aria-hidden="true"
                className="shrink-0 text-dashboard-purple"
              />
              Change status
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => selectAction(onDelete)}
              className={`${actionClass} text-dashboard-red`}
            >
              <Trash2
                size={14}
                aria-hidden="true"
                className="shrink-0 text-dashboard-red"
              />
              Delete tape
            </button>
          )}

          {!canAssign && !canChangeStage && !canDelete && (
            <p className="px-3 py-2 text-xs text-dashboard-muted">
              No actions available.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function TapeCard({
  tape,
  canAssign,
  canDelete,
  onAssign,
  onChangeStage,
  onDelete,
  editable
}: Props) {
  const [selectedOperator, setSelectedOperator] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const peopleRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const materialId = tape.tape_code ?? tape.id;
  const title = tape.metadata?.title?.trim() || "Untitled material";
  const description = tape.metadata?.summary?.trim();

  const mediaType = tape.media_type?.trim() || "";
  const format = tape.format?.trim() || "Not recorded";

  const typeLabels: Record<string, string> = {
    video: "Video",
    audio: "Audio",
    photo: "Photo",
    document: "Document"
  };

  const typeLabel =
    typeLabels[mediaType.toLowerCase()] || mediaType || "Not recorded";

  const detailsUrl = `/dashboard/admin/individual/tapes/${encodeURIComponent(
    tape.id
  )}`;

  const canChangeStage =
    editable &&
    supportsProduction(tape.media_type) &&
    tape.status !== "shipped" &&
    tape.current_station !== "shipped";

  const operators = new Map<
    string,
    NonNullable<TapeSummary["assignments"]>[number]["operator"]
  >();

  for (const assignment of tape.assignments ?? []) {
    operators.set(assignment.operator_id, assignment.operator);
  }

  const assignedOperators = Array.from(operators.entries());
  const personOpen = selectedOperator !== null;

  useEffect(() => {
    if (!personOpen) return;

    function closeOutside(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        !peopleRef.current?.contains(event.target)
      ) {
        setSelectedOperator(null);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      event.preventDefault();

      peopleRef.current
        ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
        ?.focus();

      setSelectedOperator(null);
    }

    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [personOpen]);

  return (
    <article className="relative flex w-full min-w-0 flex-col rounded-[5px] border-0 bg-dashboard-surface text-dashboard-text">
      <div className="p-4">
        <header className="flex items-center justify-between gap-3">
          <Link
            href={detailsUrl}
            title={title}
            className="
              min-w-0 flex-1 truncate
              text-[15px] font-medium capitalize leading-6
              text-dashboard-text hover:underline
            "
          >
            {title}
          </Link>

          <TapeActions
            materialId={materialId}
            canAssign={canAssign}
            canChangeStage={canChangeStage}
            canDelete={canDelete}
            onAssign={() => {
              setSelectedOperator(null);
              onAssign(tape);
            }}
            onChangeStage={() => {
              setSelectedOperator(null);
              onChangeStage(tape);
            }}
            onDelete={() => {
              setSelectedOperator(null);
              onDelete(tape);
            }}
          />
        </header>

        <Link
          href={detailsUrl}
          title="Open material details"
          className="
            mt-4 inline-flex max-w-full items-start gap-1.5
            rounded-md bg-dashboard-blue-soft px-2 py-1
            text-xs leading-5 text-dashboard-blue
            transition-colors hover:underline
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-dashboard-focus
          "
        >
          <Hash size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span className="shrink-0 font-medium">ID:</span>
          <span className="min-w-0 break-all">{materialId}</span>
        </Link>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-[5px] bg-color-hove p-3">
          <div className="min-w-0">
            <dt className="text-[11px] text-dashboard-muted">Type</dt>

            <dd className="mt-1 break-words text-xs font-medium">
              {typeLabel}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[11px] text-dashboard-muted">Format</dt>

            <dd className="mt-1 break-words text-xs font-medium">{format}</dd>
          </div>
        </dl>
      </div>

      <div ref={peopleRef} className="mt-auto">
        <footer className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            {assignedOperators.length > 0 ? (
              assignedOperators.map(([operatorId, account]) => {
                const name =
                  account.profiles?.display_name?.trim() ||
                  account.email ||
                  "Unnamed operator";

                const expanded = selectedOperator?.id === operatorId;

                return (
                  <button
                    key={operatorId}
                    type="button"
                    onClick={() =>
                      setSelectedOperator((current) =>
                        current?.id === operatorId
                          ? null
                          : { id: operatorId, name }
                      )
                    }
                    title={name}
                    aria-label={`View ${name}`}
                    aria-expanded={expanded}
                    aria-controls={expanded ? panelId : undefined}
                    className="
                      inline-flex max-w-full cursor-pointer
                      items-center gap-2 rounded p-0 text-left
                      focus-visible:outline-2
                      focus-visible:outline-offset-2
                      focus-visible:outline-dashboard-focus
                    "
                  >
                    <span
                      aria-hidden="true"
                      className={`text-[11px] font-semibold ${avatarColor(
                        operatorId
                      )}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 28,
                        height: 28,
                        flexShrink: 0,
                        borderRadius: "50%",
                        border: "1px solid var(--dashboard-border)",
                        overflow: "hidden"
                      }}
                    >
                      {Array.from(name.trim())[0]?.toUpperCase() || "?"}
                    </span>

                    <span className="min-w-0 truncate text-xs capitalize leading-4 text-dashboard-text">
                      {name}
                    </span>
                  </button>
                );
              })
            ) : (
              <span className="text-xs text-dashboard-muted">Unassigned</span>
            )}
          </div>
        </footer>

        {selectedOperator && (
          <div
            id={panelId}
            role="region"
            aria-label="Assigned person"
            className="
              mx-4 mb-4 rounded-[5px]
              border border-dashboard-border
              bg-color-hove p-3 text-dashboard-text
            "
          >
            <header className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-medium text-dashboard-muted">
                Assigned person
              </h4>

              <button
                type="button"
                onClick={() => {
                  peopleRef.current
                    ?.querySelector<HTMLButtonElement>(
                      'button[aria-expanded="true"]'
                    )
                    ?.focus();

                  setSelectedOperator(null);
                }}
                aria-label="Close assigned person details"
                className="
                  rounded p-1 text-dashboard-muted
                  hover:bg-dashboard-active
                  hover:text-dashboard-text
                  focus-visible:outline-2
                  focus-visible:outline-dashboard-focus
                "
              >
                <X size={14} aria-hidden="true" />
              </button>
            </header>

            <div className="mt-2 flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`text-[11px] font-semibold ${avatarColor(
                  selectedOperator.id
                )}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 28,
                  height: 28,
                  flexShrink: 0,
                  borderRadius: "50%"
                }}
              >
                {Array.from(selectedOperator.name.trim())[0]?.toUpperCase() ||
                  "?"}
              </span>

              <p className="min-w-0 break-words text-xs font-medium">
                {selectedOperator.name}
              </p>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
