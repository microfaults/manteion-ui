import { RulesPage } from "@/components/rules/rules-page";
import { validateRulesSearch } from "@/components/rules/rules-search";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/rules/")({
  validateSearch: validateRulesSearch,
  component: RulesPage,
});
