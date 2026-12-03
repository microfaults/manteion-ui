import { GrafanaButton } from "@/components/observability/grafana-button";
import { PrometheusErrorBanner } from "@/components/observability/prometheus-error-banner";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

afterEach(() => {
  env.isMock = false;
});

describe("GrafanaButton", () => {
  it("links to Grafana in operator builds", () => {
    render(<GrafanaButton href="http://grafana.test/d/x" />);
    expect(screen.getByRole("link", { name: "Open in Grafana" }).getAttribute("href")).toBe(
      "http://grafana.test/d/x",
    );
  });

  it("renders nothing in the mock build", () => {
    env.isMock = true;
    const { container } = render(<GrafanaButton href="http://grafana.test/d/x" />);
    expect(container.innerHTML).toBe("");
  });

  it("renders nothing without a link", () => {
    const { container } = render(<GrafanaButton />);
    expect(container.innerHTML).toBe("");
  });
});

describe("PrometheusErrorBanner", () => {
  it("renders nothing in the mock build", () => {
    env.isMock = true;
    const { container } = render(<PrometheusErrorBanner message="Prometheus unreachable" />);
    expect(container.innerHTML).toBe("");
  });

  it("is an alert in operator builds", () => {
    render(<PrometheusErrorBanner message="Prometheus unreachable" />);
    expect(screen.getByRole("alert").textContent).toContain("Prometheus unreachable");
  });
});
