import Link from "next/link";

import type {
  OperationsMaterial,
  OperationsShippingBox,
  OperationsView
} from "@/types/operations";

import {
  operationsDate,
  operationsLabel,
  operationsLinks
} from "@/lib/operations/operations-display";

const linkClass =
  "rounded text-xs font-medium text-dashboard-blue hover:underline " +
  "focus-visible:outline-2 focus-visible:outline-dashboard-focus";

const cellClass = "px-5 py-4 align-top";

function EmptyRow({ columns, message }: { columns: number; message: string }) {
  return (
    <tr>
      <td
        colSpan={columns}
        className="px-5 py-12 text-center text-[13px] text-dashboard-muted"
      >
        {message}
      </td>
    </tr>
  );
}

export function OperationsMaterialsTable({
  materials,
  view,
  loading,
  error
}: {
  materials: OperationsMaterial[];
  view: Exclude<OperationsView, "shipping">;
  loading: boolean;
  error?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <caption className="sr-only">Individual production work</caption>

        <thead className="bg-[#F3F6F4] text-dashboard-muted dark:bg-slate-800">
          <tr>
            {[
              "Material",
              "Job / box",
              "Stage",
              "Assigned operator",
              "Work / deadline",
              "Actions"
            ].map((label) => (
              <th key={label} scope="col" className="px-5 py-4 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <EmptyRow columns={6} message="Loading production work…" />
          ) : materials.length === 0 ? (
            <EmptyRow
              columns={6}
              message={
                error
                  ? "Production work could not be loaded."
                  : "No materials match this selection."
              }
            />
          ) : (
            materials.map((material) => (
              <tr
                key={material.id}
                className="border-t border-dashboard-border transition-colors hover:bg-dashboard-hover"
              >
                <td className={cellClass}>
                  <Link
                    href={operationsLinks.tape(material.id)}
                    className="break-words font-medium hover:text-dashboard-blue hover:underline"
                  >
                    {material.tape_code || material.id}
                  </Link>

                  <p className="mt-1 text-xs text-dashboard-muted">
                    {operationsLabel(material.media_type)}
                    {" · "}
                    {material.format}
                  </p>

                  {material.tape_code && (
                    <p className="mt-1 break-all text-[11px] text-dashboard-muted">
                      {material.id}
                    </p>
                  )}
                </td>

                <td className={cellClass}>
                  {material.job ? (
                    <>
                      <Link
                        href={operationsLinks.job(material.job.id)}
                        className={linkClass}
                      >
                        INV {material.job.inv_no}
                      </Link>

                      <p className="mt-1 text-xs text-dashboard-muted">
                        {material.job.name}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-dashboard-muted">
                      Job not linked
                    </p>
                  )}

                  <Link
                    href={operationsLinks.box(material.box_id)}
                    className={`mt-2 inline-block ${linkClass}`}
                  >
                    {material.box_id}
                  </Link>

                  {material.box_closed && (
                    <p className="mt-2 text-xs text-dashboard-amber">
                      Box closed — read-only
                    </p>
                  )}
                </td>

                <td className={cellClass}>
                  <span className="inline-flex rounded-full bg-dashboard-hover px-2.5 py-1 text-xs font-medium">
                    {operationsLabel(material.current_station)}
                  </span>
                </td>

                <td className={cellClass}>
                  {material.assigned_operator ? (
                    <>
                      <p>{material.assigned_operator.name}</p>

                      {material.assigned_operator.status !== "active" && (
                        <p className="mt-1 text-xs text-dashboard-red">
                          Account inactive
                        </p>
                      )}
                    </>
                  ) : (
                    <span className="text-dashboard-muted">Unassigned</span>
                  )}
                </td>

                <td className={cellClass}>
                  <p className="text-xs text-dashboard-muted">
                    Material deadline
                  </p>

                  <p
                    className={`mt-1 ${
                      view === "overdue" ? "font-medium text-dashboard-red" : ""
                    }`}
                  >
                    {operationsDate(material.due_at)}
                  </p>

                  {material.active_work.map((work) => (
                    <div
                      key={work.id}
                      className="mt-3 rounded-lg bg-[#F3F6F4] p-3 dark:bg-slate-900"
                    >
                      <p className="text-xs font-medium">
                        {operationsLabel(work.status)}
                        {" · "}
                        {operationsLabel(work.stage)}
                      </p>

                      <p className="mt-1 text-xs text-dashboard-muted">
                        Performed by {work.operator?.name || "Not recorded"}
                      </p>

                      <p className="mt-1 text-xs text-dashboard-muted">
                        Started {operationsDate(work.started_at)}
                      </p>

                      {!work.stage_matches_current && (
                        <p className="mt-2 text-xs text-dashboard-red">
                          Work stage differs from current stage. Review this
                          material.
                        </p>
                      )}
                    </div>
                  ))}
                </td>

                <td className={cellClass}>
                  <Link
                    href={operationsLinks.tape(material.id)}
                    className={`whitespace-nowrap ${linkClass}`}
                  >
                    Open material
                  </Link>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function OperationsShippingTable({
  boxes,
  loading,
  error
}: {
  boxes: OperationsShippingBox[];
  loading: boolean;
  error?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <caption className="sr-only">Boxes eligible for shipping</caption>

        <thead className="bg-[#F3F6F4] text-dashboard-muted dark:bg-slate-800">
          <tr>
            {["Box", "Individual job", "Materials", "Closed", "Actions"].map(
              (label) => (
                <th key={label} scope="col" className="px-5 py-4 font-medium">
                  {label}
                </th>
              )
            )}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <EmptyRow columns={5} message="Loading shipping-ready boxes…" />
          ) : boxes.length === 0 ? (
            <EmptyRow
              columns={5}
              message={
                error
                  ? "Boxes could not be loaded."
                  : "No boxes currently meet the shipping conditions."
              }
            />
          ) : (
            boxes.map((box) => (
              <tr
                key={box.id}
                className="border-t border-dashboard-border hover:bg-dashboard-hover"
              >
                <td className={cellClass}>
                  <Link
                    href={operationsLinks.box(box.id)}
                    className="font-medium hover:text-dashboard-blue hover:underline"
                  >
                    {box.id}
                  </Link>

                  <p className="mt-2 text-xs text-dashboard-green">
                    Eligible at last refresh
                  </p>
                </td>

                <td className={cellClass}>
                  {box.job ? (
                    <>
                      <Link
                        href={operationsLinks.job(box.job.id)}
                        className={linkClass}
                      >
                        INV {box.job.inv_no}
                      </Link>

                      <p className="mt-1 text-xs text-dashboard-muted">
                        {box.job.name}
                      </p>
                    </>
                  ) : (
                    "Not linked"
                  )}
                </td>

                <td className={cellClass}>{box.total_materials}</td>

                <td className={cellClass}>{operationsDate(box.closed_at)}</td>

                <td className={cellClass}>
                  <Link
                    href={operationsLinks.box(box.id)}
                    className={`whitespace-nowrap ${linkClass}`}
                  >
                    Open box
                  </Link>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
