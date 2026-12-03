import { Button, IconButton, buttonVariants } from "@/components/ui/button";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { X } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

describe("buttonVariants", () => {
  it.each(["primary", "default"] as const)("%s uses the primary hover and pressed tokens", (v) => {
    const cls = buttonVariants({ variant: v });
    expect(cls).toContain("hover:bg-primary-hover");
    expect(cls).toContain("active:bg-primary-active");
    expect(cls).not.toContain("/90");
  });

  it("destructive uses the destructive hover and pressed tokens", () => {
    const cls = buttonVariants({ variant: "destructive" });
    expect(cls).toContain("hover:bg-destructive-hover");
    expect(cls).toContain("active:bg-destructive-active");
    expect(cls).not.toContain("/90");
  });

  it("outline takes border-strong, leaving input to form controls", () => {
    const cls = buttonVariants({ variant: "outline" });
    expect(cls).toContain("border-border-strong");
    expect(cls).not.toContain("border-input");
  });
});

describe("Button", () => {
  it.each([
    ["xs", "h-target"],
    ["sm", "h-control-sm"],
    ["md", "h-control-md"],
    ["default", "h-control-md"],
    ["lg", "h-control-lg"],
    ["icon", "size-control-md"],
  ] as const)("size %s uses %s", (size, cls) => {
    expect(buttonVariants({ size })).toContain(cls);
  });

  it("pads lg with space-5, not shadcn's px-8", () => {
    expect(buttonVariants({ size: "lg" })).toContain("px-5");
    expect(buttonVariants({ size: "lg" })).not.toContain("px-8");
  });

  it("uses the base layer's focus outline, not ring classes", () => {
    expect(buttonVariants({})).not.toContain("focus-visible:ring");
    expect(buttonVariants({})).not.toContain("outline-none");
  });

  it("is type=button by default", () => {
    render(<Button>Save rule</Button>);
    expect(screen.getByRole("button", { name: "Save rule" }).getAttribute("type")).toBe("button");
  });

  it("loading keeps the label and focus, reads as busy, shows a spinner and ignores clicks", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save rule
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save rule" }) as HTMLButtonElement;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.disabled).toBe(false);
    expect(button.querySelector("svg")?.getAttribute("class")).toContain("lucide-loader-circle");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
    await user.tab();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(button);
  });

  it("href renders a link styled as a button", () => {
    render(
      <Button href="https://grafana.example/d/x" variant="outline">
        Open in Grafana
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open in Grafana" });
    expect(link.getAttribute("href")).toBe("https://grafana.example/d/x");
    expect(link.className).toContain("border-border-strong");
  });
});

describe("IconButton", () => {
  it("is named by its label and shows the same words as a tooltip on focus, without describing itself", async () => {
    const user = userEvent.setup();
    render(<IconButton icon={X} label="Close panel" />);
    await user.tab();
    const button = screen.getByRole("button", { name: "Close panel" });
    expect(document.activeElement).toBe(button);
    expect(screen.getByRole("tooltip").textContent).toContain("Close panel");
    expect(button.getAttribute("aria-describedby")).toBeNull();
    expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders no tooltip with tooltip={false}", async () => {
    const user = userEvent.setup();
    render(<IconButton icon={X} label="Dismiss" tooltip={false} size="xs" />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Dismiss" }).className).toContain("size-target");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("pads to the 44px touch target below the nav breakpoint", () => {
    render(<IconButton icon={X} label="Close" tooltip={false} />);
    const cls = screen.getByRole("button", { name: "Close" }).className;
    expect(cls).toContain("max-nav:min-h-target-touch");
    expect(cls).toContain("max-nav:min-w-target-touch");
  });
});
