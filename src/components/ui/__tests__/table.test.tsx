import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

function renderTable(row: React.ReactNode) {
  return render(
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{row}</TableBody>
    </Table>,
  );
}

describe("Table", () => {
  it("sets header cells in mono-label caps (cn keeps the type key)", () => {
    renderTable(null);
    const cls = screen.getByRole("columnheader", { name: "Name" }).className;
    for (const c of ["font-mono", "text-mono-label", "uppercase", "text-muted-foreground"]) {
      expect(cls.split(" ")).toContain(c);
    }
    expect(cls).not.toContain("text-xs");
    expect(cls).not.toContain("tracking-wide");
  });

  it("hovers a clickable row on accent", () => {
    renderTable(
      <TableRow clickable>
        <td>a</td>
      </TableRow>,
    );
    expect(screen.getByRole("button").className).toContain("hover:bg-accent");
  });

  it("marks the selected row with primary-muted", () => {
    renderTable(
      <TableRow selected>
        <td>b</td>
      </TableRow>,
    );
    const row = screen.getByText("b").closest("tr");
    expect(row?.getAttribute("data-state")).toBe("selected");
    expect(row?.className).toContain("data-[state=selected]:bg-primary-muted");
  });
});
