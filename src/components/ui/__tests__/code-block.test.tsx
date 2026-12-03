import { CodeBlock } from "@/components/ui/code-block";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

describe("CodeBlock", () => {
  it("shows the language and copies the code", async () => {
    const user = userEvent.setup();
    render(<CodeBlock language="bash">kubectl get pods</CodeBlock>);
    expect(screen.getByText("bash").className).toContain("text-mono-label");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(await navigator.clipboard.readText()).toBe("kubectl get pods");
  });

  it("floats the copy button without a language", () => {
    render(<CodeBlock>{"{}"}</CodeBlock>);
    const button = screen.getByRole("button", { name: "Copy code" });
    expect(button.closest(".absolute")).not.toBeNull();
  });

  it("makes the pre focusable so it can be scrolled", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <CodeBlock copy={false} wrap maxHeight={200}>
        {"a\nb"}
      </CodeBlock>,
    );
    const pre = container.querySelector("pre") as HTMLElement;
    expect(pre.tabIndex).toBe(0);
    expect(pre.className).toContain("whitespace-pre-wrap");
    expect(pre.style.maxHeight).toBe("200px");
    expect(screen.queryByRole("button")).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(pre);
  });

  it("offers no copy for non-string children", () => {
    render(
      <CodeBlock>
        <span>rich</span>
      </CodeBlock>,
    );
    expect(screen.getByText("rich")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders an InlineId when inline", () => {
    const { container } = render(<CodeBlock inline>rule-014</CodeBlock>);
    expect(container.querySelector("pre")).toBeNull();
    expect((container.firstChild as HTMLElement).className).toContain("bg-surface-sunken");
    expect(screen.getByText("rule-014")).not.toBeNull();
  });
});
