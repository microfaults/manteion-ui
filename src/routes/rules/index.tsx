import { RulesPage } from "@/components/rules/rules-page";
import { validateDetailSearch } from "@/lib/use-detail-selection";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/rules/")({
  validateSearch: validateDetailSearch,
  component: RulesPage,
});
