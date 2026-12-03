import { ExperimentDetail } from "@/components/experiments/experiment-detail";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/experiments/$experimentId")({
  component: ExperimentDetailPage,
});

/** The page is ExperimentDetail's: it owns the header, whose tab band holds
 *  the experiment's views. */
function ExperimentDetailPage() {
  const { experimentId } = Route.useParams();
  const navigate = useNavigate();
  return (
    <ExperimentDetail
      experimentId={experimentId}
      onDeleted={() => navigate({ to: "/experiments" })}
    />
  );
}
