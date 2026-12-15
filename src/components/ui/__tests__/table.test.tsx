import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

function renderTable(row: React.ReactNode, head: React.ReactNode = <TableHead>Name</TableHead>) {
  return render(
    <Table>
      <TableHeader>
        <TableRow>{head}</TableRow>
      </TableHeader>
      <TableBody>{row}</TableBody>
    </Table>,
  );
}

describe("Table", () => {
  it("sets header cells in mono-label caps on the sunken band (cn keeps the type key)", () => {
    renderTable(null);
    const cls = screen.getByRole("columnheader", { name: "Name" }).className;
    for (const c of [
      "font-mono",
      "text-mono-label",
      "uppercase",
      "text-muted-foreground",
      "bg-surface-sunken",
      "border-border-strong",
      "sticky",
    ]) {
      expect(cls.split(" ")).toContain(c);
    }
    expect(cls).not.toContain("text-xs");
    expect(cls).not.toContain("tracking-wide");
  });

  it("keeps a clickable row a row: a tab stop on accent hover that opens with Enter", () => {
    const onClick = vi.fn();
    renderTable(
      <TableRow clickable onClick={onClick}>
        <td>a</td>
      </TableRow>,
    );
    const row = screen.getByText("a").closest("tr") as HTMLElement;
    expect(screen.queryByRole("button")).toBeNull();
    expect(row.tabIndex).toBe(0);
    expect(row.className).toContain("hover:bg-accent");
    fireEvent.keyDown(row, { key: "Enter" });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("marks the selected row with aria-selected and primary-muted", () => {
    renderTable(
      <TableRow selected>
        <td>b</td>
      </TableRow>,
    );
    const row = screen.getByText("b").closest("tr");
    expect(row?.getAttribute("data-state")).toBe("selected");
    expect(row?.getAttribute("aria-selected")).toBe("true");
    expect(row?.className).toContain("data-[state=selected]:bg-primary-muted");
  });

  it("makes a sortable header a button inside the th and sets aria-sort", () => {
    const onSort = vi.fn();
    const { rerender } = renderTable(
      null,
      <TableHead sortable sort={null} onSort={onSort}>
        Name
      </TableHead>,
    );
    const th = screen.getByRole("columnheader", { name: "Name" });
    expect(th.getAttribute("aria-sort")).toBe("none");
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSort).toHaveBeenCalled();
    rerender(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead sortable sort="desc" onSort={onSort}>
              Name
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe(
      "descending",
    );
  });
});
