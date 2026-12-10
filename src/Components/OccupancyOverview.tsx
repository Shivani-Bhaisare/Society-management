"use client";

import { useMemo } from "react";

/* ---------- Types ---------- */

type CellStatus = "Occupied" | "Available" | "Reserved" | "Maintenance Blocked";

type Cell = {
  id: string; // slot id, e.g. "P-A-001"
  status: CellStatus;
};

/* ---------- Colors (from the design) ---------- */

const statusColor: Record<CellStatus, string> = {
  Occupied: "#1A72E6",
  Available: "#B3D9C7",
  Reserved: "#ED9C22",
  "Maintenance Blocked": "#DE4343",
};

/* ---------- Data (replace with API data later) ---------- */

// Legend numbers shown under the grid
// TODO: load these from the API, e.g. GET /api/parking/occupancy
const summary: { status: CellStatus; count: number; percent: string }[] = [
  { status: "Occupied", count: 180, percent: "80%" },
  { status: "Available", count: 40, percent: "18%" },
  { status: "Reserved", count: 10, percent: "05%" },
  { status: "Maintenance Blocked", count: 5, percent: "02%" },
];

// Slot layout, one string per row
// O = Occupied, A = Available, R = Reserved, M = Maintenance Blocked
const layout = [
  "ROOOOOOOOOOMOOOOOOOROOOROOOR",
  "OOOOOOOOOOOMOOOOOOOOOROOOORR",
  "OOOOOOOOOOOMOOOOOOROOOOOOORO",
  "OOOOOOOOOOMAAAAAAAAAAAAAAAAO",
];

const codeToStatus: Record<string, CellStatus> = {
  O: "Occupied",
  A: "Available",
  R: "Reserved",
  M: "Maintenance Blocked",
};

/* ---------- Occupancy Overview (bar + slot grid + legend) ---------- */

export default function OccupancyOverview({
  onCellClick,
}: {
  // Called when a slot cell is clicked (open its details here)
  onCellClick?: (cell: Cell) => void;
}) {
  // Turn the layout strings into a flat list of cells with slot ids
  const cells = useMemo<Cell[]>(() => {
    let n = 0;
    return layout.flatMap((row) =>
      row.split("").map((code) => {
        n += 1;
        return {
          id: `P-A-${String(n).padStart(3, "0")}`,
          status: codeToStatus[code],
        };
      }),
    );
  }, []);

  // Total count, used for the top bar widths
  const total = summary.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[#272D39] bg-[#10131A] p-3 sm:p-4">
      {/* Top bar: share of each status */}
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        {summary.map((s) => (
          <span
            key={s.status}
            className="h-full"
            style={{
              width: `${(s.count / total) * 100}%`,
              background: statusColor[s.status],
            }}
          />
        ))}
      </div>

      {/* Slot grid (cells wrap to more rows on small screens) */}
      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
        {cells.map((c) => (
          <button
            key={c.id}
            type="button"
            title={`${c.id} · ${c.status}`}
            aria-label={`${c.id} ${c.status}`}
            onClick={() =>
              onCellClick ? onCellClick(c) : console.log("open slot", c) // TODO: open slot details
            }
            className="h-4.5 w-4.5 cursor-pointer rounded-sm transition hover:scale-110 hover:opacity-90 sm:h-5.5 sm:w-5.5"
            style={{ background: statusColor[c.status] }}
          />
        ))}
      </div>

      {/* Legend (1 col mobile, 2 cols small, 4 cols laptop) */}
      <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {summary.map((s) => (
          <div
            key={s.status}
            className="flex items-center justify-between gap-2 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ background: statusColor[s.status] }}
              />
              <span className="truncate text-[11px] text-slate-300">
                {s.status}{" "}
                <span className="font-semibold text-white">
                  {String(s.count).padStart(2, "0")}
                </span>
              </span>
            </span>
            <span className="shrink-0 text-[11px] font-medium text-slate-400">
              {s.percent}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}