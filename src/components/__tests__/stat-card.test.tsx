import { StatCard } from "@/components/stat-card";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("StatCard", () => {
  it("sets tabular figures on the value only, since the body no longer does", () => {
    render(<StatCard label="Request rate" value="412 req/s" footer="faults-lab · last 5 min" />);
    expect(screen.getByText("412 req/s").className).toContain("tabular-nums");
    expect(screen.getByText("faults-lab · last 5 min").className).not.toContain("tabular-nums");
  });
});
