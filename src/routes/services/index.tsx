import { ServicesPage } from "@/components/services/services-page";
import { validateDetailSearch } from "@/lib/use-detail-selection";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/services/")({
  validateSearch: validateDetailSearch,
  component: ServicesPage,
});
