import { FaultsPage } from "@/components/faults/faults-page";
import { validateFaultsSearch } from "@/components/faults/faults-search";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/faults/")({
  validateSearch: validateFaultsSearch,
  component: FaultsPage,
});
