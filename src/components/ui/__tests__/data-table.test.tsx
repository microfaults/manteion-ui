import {
  DataTable,
  type DataTableColumn,
  FilterChip,
  TableToolbar,
  toolbarCount,
} from "@/components/ui/data-table";
import { Switch } from "@/components/ui/switch";
import { middle } from "@/lib/utils";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

interface Item {
  id: string;
  name: string;
  count: number;
}

const ROWS: Item[] = [
  { id: "a", name: "bravo", count: 3 },
  { id: "b", name: "alpha", count: 10 },
  { id: "c", name: "charlie", count: 2 },
];

const COLUMNS: DataTableColumn<Item>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "count", header: "Count", numeric: true, sortable: true },
];

const order = () =>
  Array.from(document.querySelectorAll("tbody tr[data-row-id]")).map((r) =>
    r.getAttribute("data-row-id"),
  );

describe("DataTable", () => {
  it("renders a real table with column headers and a hidden caption", () => {
    render(<DataTable columns={COLUMNS} rows={ROWS} caption="Items" />);
    const table = screen.getByRole("table", { name: "Items" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(2);
    expect(table.querySelector("caption")?.className).toContain("sr-only");
    for (const th of within(table).getAllByRole("columnheader")) {
      expect(th.getAttribute("scope")).toBe("col");
    }
  });

  it("sorts ascending, then descending, then not at all from a sortable header", () => {
    render(<DataTable columns={COLUMNS} rows={ROWS} />);
    const th = screen.getByRole("columnheader", { name: "Name" });
    const button = within(th).getByRole("button", { name: "Name" });
    expect(th.getAttribute("aria-sort")).toBe("none");
    expect(order()).toEqual(["a", "b", "c"]);
    fireEvent.click(button);
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    expect(order()).toEqual(["b", "a", "c"]);
    fireEvent.click(button);
    expect(th.getAttribute("aria-sort")).toBe("descending");
    expect(order()).toEqual(["c", "a", "b"]);
    fireEvent.click(button);
    expect(th.getAttribute("aria-sort")).toBe("none");
    expect(order()).toEqual(["a", "b", "c"]);
  });

  it("sorts numbers numerically", () => {
    render(<DataTable columns={COLUMNS} rows={ROWS} defaultSort={{ key: "count", dir: "asc" }} />);
    expect(order()).toEqual(["c", "a", "b"]);
  });

  it("leaves sorting to the caller when onSortChange is given", () => {
    const onSortChange = vi.fn();
    render(<DataTable columns={COLUMNS} rows={ROWS} sort={null} onSortChange={onSortChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSortChange).toHaveBeenCalledWith({ key: "name", dir: "asc" });
    expect(order()).toEqual(["a", "b", "c"]);
  });

  it("sorts by sortValue when given", () => {
    const cols: DataTableColumn<Item>[] = [
      { key: "name", header: "Name", sortable: true, sortValue: (r) => r.name.length },
    ];
    render(<DataTable columns={cols} rows={ROWS} defaultSort={{ key: "name", dir: "desc" }} />);
    expect(order()).toEqual(["c", "a", "b"]);
  });

  it("shows skeleton rows under the kept header while loading, never text", () => {
    const { container } = render(
      <DataTable columns={COLUMNS} rows={[]} loading skeletonRows={4} />,
    );
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeTruthy();
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
    expect(container.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(screen.queryByText(/Loading/)).toBeNull();
  });

  it("shows the empty state, or the no-results state when given, inside the frame with the header kept", () => {
    const { rerender } = render(<DataTable columns={COLUMNS} rows={[]} />);
    expect(screen.getByText("Nothing here yet.")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeTruthy();
    rerender(
      <DataTable columns={COLUMNS} rows={[]} empty="No items." noResults="Nothing matches." />,
    );
    expect(screen.getByText("Nothing matches.").closest("table")).toBeTruthy();
    // Kept in the visible part of a table wider than its frame.
    const box = screen.getByText("Nothing matches.").closest("[data-part='table-state']");
    expect(box?.className).toContain("sticky");
    expect(box?.className).toContain("left-0");
    expect(screen.queryByText("No items.")).toBeNull();
  });

  it("opens a row on click, Enter and Space", async () => {
    const onRowClick = vi.fn();
    const user = userEvent.setup();
    render(<DataTable columns={COLUMNS} rows={ROWS} onRowClick={onRowClick} />);
    const row = screen.getByText("alpha").closest("tr") as HTMLElement;
    await user.click(screen.getByText("alpha"));
    row.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onRowClick).toHaveBeenCalledTimes(3);
    expect(onRowClick).toHaveBeenCalledWith(ROWS[1]);
  });

  it("ignores clicks and keys that start on a control inside the row", async () => {
    const onRowClick = vi.fn();
    const onButton = vi.fn();
    const onSwitch = vi.fn();
    const user = userEvent.setup();
    const cols: DataTableColumn<Item>[] = [
      ...COLUMNS,
      {
        key: "controls",
        header: "Controls",
        render: (r) => (
          <>
            <button type="button" onClick={onButton}>
              Act on {r.name}
            </button>
            <Switch aria-label={`Toggle ${r.name}`} onCheckedChange={onSwitch} />
          </>
        ),
      },
    ];
    render(<DataTable columns={cols} rows={ROWS} onRowClick={onRowClick} />);
    await user.click(screen.getByRole("button", { name: "Act on alpha" }));
    await user.click(screen.getByRole("switch", { name: "Toggle alpha" }));
    screen.getByRole("switch", { name: "Toggle bravo" }).focus();
    await user.keyboard(" ");
    expect(onButton).toHaveBeenCalledTimes(1);
    expect(onSwitch).toHaveBeenCalledTimes(2);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("marks the selected row", () => {
    render(<DataTable columns={COLUMNS} rows={ROWS} selectedId="b" onRowClick={() => {}} />);
    const row = screen.getByText("alpha").closest("tr") as HTMLElement;
    expect(row.getAttribute("aria-selected")).toBe("true");
    expect(row.getAttribute("data-state")).toBe("selected");
    expect(screen.getByText("bravo").closest("tr")?.getAttribute("aria-selected")).toBeNull();
  });

  it("cuts ids in the middle at 28 characters, keeps the full id for screen readers, and never cuts other cells", () => {
    const id = "exp-sample-catalog-latency-0123456789";
    const cols: DataTableColumn<{ id: string; service: string }>[] = [
      { key: "id", header: "Id", mono: true, truncate: "middle" },
      { key: "service", header: "Service", mono: true },
    ];
    const service = "productcatalogservice-with-a-very-long-name";
    render(<DataTable columns={cols} rows={[{ id, service }]} />);
    expect(middle(id, 28)).toBe("exp-sample-cat…cy-0123456789");
    const cell = screen.getByTitle(id);
    expect(within(cell).getByText(middle(id, 28))).toBeTruthy();
    expect(within(cell).getByText(id).className).toContain("sr-only");
    expect(screen.getByText(service).textContent).toBe(service);
  });

  it("puts the table directly in the scrolling area", () => {
    render(<DataTable columns={COLUMNS} rows={ROWS} loading={false} />);
    const table = screen.getByRole("table");
    const scroller = table.parentElement as HTMLElement;
    expect(scroller.className).toContain("overflow-auto");
    expect(scroller.parentElement?.className).toContain("overflow-hidden");
    for (const th of screen.getAllByRole("columnheader")) {
      expect(th.className.split(" ")).toContain("sticky");
    }
    const { container } = render(<DataTable columns={COLUMNS} rows={[]} loading />);
    const busy = container.querySelector("[aria-busy='true']") as HTMLElement;
    expect(busy.querySelector("table")?.parentElement).toBe(busy);
  });
});

describe("TableToolbar", () => {
  it("counts rows", () => {
    expect(toolbarCount(14, 14, "rule")).toBe("14 rules");
    expect(toolbarCount(6, 14, "rule")).toBe("6 of 14 rules");
    expect(toolbarCount(1, 1, "rule")).toBe("1 rule");
    expect(toolbarCount(0, 0, "rule")).toBe("No rules");
    render(<TableToolbar shown={6} total={14} noun="rule" />);
    const count = screen.getByText("6 of 14 rules");
    expect(count.getAttribute("aria-live")).toBe("polite");
    expect(screen.getByRole("search")).toBeTruthy();
  });

  it("clears the search", async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<TableToolbar search="cart" onSearch={onSearch} searchLabel="Search rules" />);
    expect(screen.getByRole("textbox", { name: "Search rules" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onSearch).toHaveBeenCalledWith("");
  });
});

describe("FilterChip", () => {
  it("toggles aria-pressed and shows the check and the count", async () => {
    const onPressedChange = vi.fn();
    const user = userEvent.setup();
    const { rerender, container } = render(
      <FilterChip count={4} onPressedChange={onPressedChange}>
        latency
      </FilterChip>,
    );
    const chip = screen.getByRole("button", { name: /latency/ });
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByText("4")).toBeTruthy();
    await user.click(chip);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    rerender(
      <FilterChip pressed count={4} onPressedChange={onPressedChange}>
        latency
      </FilterChip>,
    );
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector("svg")).toBeTruthy();
    expect(chip.className).toContain("bg-primary-muted");
  });
});

describe("FilterChip edges", () => {
  it("gives an unpressed chip the input edge, never border-strong", () => {
    render(<FilterChip>network</FilterChip>);
    const chip = screen.getByRole("button", { name: "network" });
    expect(chip.className.split(" ")).toContain("border-input");
    expect(chip.className).not.toContain("border-border-strong");
  });

  it("gives a pressed chip the primary edge", () => {
    render(<FilterChip pressed>network</FilterChip>);
    const chip = screen.getByRole("button", { name: "network" });
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(chip.className.split(" ")).toContain("border-primary");
    expect(chip.className).not.toContain("border-border-strong");
  });
});

describe("DataTable narrow columns and order", () => {
  it("hides a hideBelow column's header, cells and skeleton cells below 900px", () => {
    const columns: DataTableColumn<Item>[] = [
      { key: "name", header: "Name" },
      { key: "count", header: "Count", numeric: true, hideBelow: "nav" },
    ];
    const { rerender } = render(<DataTable columns={columns} rows={ROWS} />);
    expect(screen.getByRole("columnheader", { name: "Count" }).className).toContain(
      "max-nav:hidden",
    );
    expect(screen.getByRole("columnheader", { name: "Name" }).className).not.toContain(
      "max-nav:hidden",
    );
    const cell = screen.getByText("10").closest("td") as HTMLElement;
    expect(cell.className).toContain("max-nav:hidden");
    expect((screen.getByText("alpha").closest("td") as HTMLElement).className).not.toContain(
      "max-nav:hidden",
    );
    rerender(<DataTable columns={columns} rows={[]} loading />);
    const firstRow = document.querySelector("tbody tr") as HTMLElement;
    const tds = firstRow.querySelectorAll("td");
    expect(tds[0]?.className).not.toContain("max-nav:hidden");
    expect(tds[1]?.className).toContain("max-nav:hidden");
  });

  it("hides a hideBelow split column below 1200px", () => {
    const columns: DataTableColumn<Item>[] = [
      { key: "name", header: "Name" },
      { key: "count", header: "Count", numeric: true, hideBelow: "split" },
    ];
    render(<DataTable columns={columns} rows={ROWS} />);
    expect(screen.getByRole("columnheader", { name: "Count" }).className).toContain(
      "max-split:hidden",
    );
    expect((screen.getByText("10").closest("td") as HTMLElement).className).toContain(
      "max-split:hidden",
    );
  });

  it("sorts strings with numeric collation: 50ms before 100ms", () => {
    const rows = [
      { id: "x", name: "latency 100ms", count: 1 },
      { id: "y", name: "Latency 50ms", count: 2 },
      { id: "z", name: "latency 9ms", count: 3 },
    ];
    render(<DataTable columns={COLUMNS} rows={rows} defaultSort={{ key: "name", dir: "asc" }} />);
    const names = Array.from(document.querySelectorAll("tbody tr[data-row-id]")).map((r) =>
      r.getAttribute("data-row-id"),
    );
    expect(names).toEqual(["z", "y", "x"]);
  });
});

describe("DataTable containment", () => {
  it("positions its frame, so the visually hidden caption never stretches the page", () => {
    render(<DataTable caption="Things" columns={[{ key: "name", header: "Name" }]} rows={[]} />);
    const caption = screen.getByText("Things");
    expect(caption.className).toContain("sr-only");
    const frame = caption.closest("table")?.parentElement?.parentElement as HTMLElement;
    expect(frame.className.split(" ")).toContain("relative");
  });
});
