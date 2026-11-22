"use client";

import { useId, useRef, useState, type ReactNode } from "react";

import {
  Activity,
  ClipboardList,
  ListChecks,
  type LucideIcon
} from "lucide-react";

type TabKey = "overview" | "checklist" | "activity";

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: LucideIcon;
}> = [
  {
    key: "overview",
    label: "Overview",
    icon: ClipboardList
  },
  {
    key: "checklist",
    label: "Checklist",
    icon: ListChecks
  },
  {
    key: "activity",
    label: "Activity & Comments",
    icon: Activity
  }
];

interface TaskDetailsTabsProps {
  children: Record<TabKey, ReactNode>;
}

export default function TaskDetailsTabs({ children }: TaskDetailsTabsProps) {
  const id = useId();
  const [active, setActive] = useState<TabKey>("overview");

  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Assignment details"
        aria-orientation="horizontal"
        className="grid grid-cols-3 gap-1 rounded-lg bg-dashboard-hover p-1.5"
      >
        {TABS.map((tab, index) => {
          const selected = active === tab.key;
          const Icon = tab.icon;

          return (
            <button
              key={tab.key}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              id={`${id}-${tab.key}-tab`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${id}-${tab.key}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.key)}
              onKeyDown={(event) => {
                let target: number;

                switch (event.key) {
                  case "ArrowRight":
                    target = (index + 1) % TABS.length;
                    break;
                  case "ArrowLeft":
                    target = (index - 1 + TABS.length) % TABS.length;
                    break;
                  case "Home":
                    target = 0;
                    break;
                  case "End":
                    target = TABS.length - 1;
                    break;
                  default:
                    return;
                }

                event.preventDefault();
                setActive(TABS[target].key);
                buttons.current[target]?.focus();
              }}
              className={`
                inline-flex min-h-10 items-center justify-center
                gap-2 rounded-md px-3 py-2 text-[13px] font-medium
                transition-colors
                focus-visible:outline-2
                focus-visible:outline-dashboard-focus
                ${
                  selected
                    ? "bg-dashboard-surface text-dashboard-text shadow-sm"
                    : "text-dashboard-muted hover:text-dashboard-text"
                }
              `}
            >
              <Icon
                size={14}
                aria-hidden="true"
                className={selected ? "text-dashboard-blue" : ""}
              />

              {tab.label}
            </button>
          );
        })}
      </div>

      {TABS.map((tab) => (
        <div
          key={tab.key}
          id={`${id}-${tab.key}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-${tab.key}-tab`}
          hidden={active !== tab.key}
          tabIndex={0}
          className="space-y-5 rounded-lg focus-visible:outline-2 focus-visible:outline-dashboard-focus"
        >
          {children[tab.key]}
        </div>
      ))}
    </div>
  );
}
