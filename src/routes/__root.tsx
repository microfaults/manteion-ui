import { Shell } from "@/components/layout/shell";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { IS_MOCK } from "@/lib/env";
import type { QueryClient } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext, useRouterState } from "@tanstack/react-router";

interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
});

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // The demo's landing page at `/` is a standalone page, outside the console shell.
  const landing = IS_MOCK && pathname === "/";
  // One tooltip provider (300ms, design system) and one toast region for the app.
  return (
    <TooltipProvider>
      {landing ? (
        <Outlet />
      ) : (
        <Shell>
          <Outlet />
        </Shell>
      )}
      <Toaster />
    </TooltipProvider>
  );
}
