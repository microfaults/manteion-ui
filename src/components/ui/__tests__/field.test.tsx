import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("Field", () => {
  it("labels its control with a real label for", () => {
    render(
      <Field label="Rule name">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Rule name");
    expect(input.tagName).toBe("INPUT");
    const label = screen.getByText("Rule name").closest("label");
    expect(label?.getAttribute("for")).toBe(input.id);
  });

  it("keeps the control's own id", () => {
    render(
      <Field label="Name">
        <Input id="ds-name" />
      </Field>,
    );
    expect(screen.getByLabelText("Name").id).toBe("ds-name");
  });

  it("describes the control by its error first, then its help, and marks it invalid", () => {
    render(
      <Field label="Duration" help="Seconds per phase." error="Duration must be at least 10s.">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Duration");
    const ids = (input.getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
      "Duration must be at least 10s.",
      "Seconds per phase.",
    ]);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const error = document.getElementById(ids[0] ?? "");
    expect(error?.className).toContain("text-destructive");
    expect(error?.querySelector("svg")?.getAttribute("class")).toContain("lucide-circle-x");
  });

  it("marks required controls and hides the asterisk from screen readers", () => {
    render(
      <Field label="Service" required>
        <Input />
      </Field>,
    );
    // The accessible name leaves out the aria-hidden asterisk.
    const input = screen.getByRole("textbox", { name: "Service" });
    expect(input.getAttribute("aria-required")).toBe("true");
    const star = screen.getByText("*");
    expect(star.getAttribute("aria-hidden")).toBe("true");
    expect(star.className).toContain("text-muted-foreground");
  });

  it("says Optional after the label", () => {
    render(
      <Field label="Description" optional>
        <Input />
      </Field>,
    );
    expect(screen.getByText("Optional")).toBeTruthy();
  });

  it("puts the label in a 160px column when horizontal", () => {
    const { container } = render(
      <Field label="Priority" orientation="horizontal" help="Higher runs first.">
        <Input />
      </Field>,
    );
    expect((container.firstChild as HTMLElement).className).toContain(
      "grid-cols-[160px_minmax(0,1fr)]",
    );
    expect(screen.getByText("Higher runs first.").className).toContain("col-start-2");
  });
});
