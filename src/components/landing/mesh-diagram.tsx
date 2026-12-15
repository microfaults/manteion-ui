/**
 * One fault on Online Boutique, drawn on the landing artboard's 960 by 380
 * grid: request path in grey, control plane dashed in the primary colour,
 * the injected hop in the status-down colour. Only the services the example
 * touches are shown.
 *
 * Two layouts of the same diagram: the wide one scales to its container from
 * the nav breakpoint (900px) up and never scrolls sideways; below it a
 * vertical one, drawn 320 units wide, keeps the same nodes, frame, captions
 * and tones at a readable size on a phone.
 */
import { cn } from "@/lib/utils";

const LABEL =
  "How one fault runs on Online Boutique: zeus sends load to the frontend, which reaches productcatalogservice directly and through recommendationservice; the atropos SDK compiled into productcatalogservice adds 50 ms to each request it receives; manteion controls atropos and zeus";

type Tone = "request" | "control" | "fault";

const strokeClass: Record<Tone, string> = {
  request: "stroke-muted-foreground",
  control: "stroke-primary",
  fault: "stroke-status-down",
};
const headClass: Record<Tone, string> = {
  request: "fill-muted-foreground",
  control: "fill-primary",
  fault: "fill-status-down",
};
type Layout = "wide" | "tall";
const markerId = (layout: Layout, tone: Tone) => `mesh-arrow-${layout}-${tone}`;

/** A straight segment in host coordinates; `arrow` adds a head at (x2, y2). */
function Line({
  x1,
  y1,
  x2,
  y2,
  tone,
  arrow = true,
  layout = "wide",
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tone: Tone;
  arrow?: boolean;
  layout?: Layout;
}) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      className={strokeClass[tone]}
      strokeWidth={2}
      strokeLinecap="round"
      strokeDasharray={tone === "control" ? "6 6" : undefined}
      markerEnd={arrow ? `url(#${markerId(layout, tone)})` : undefined}
    />
  );
}

interface NodeProps {
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  /** Second line under the name; omitted for single-line nodes. */
  subtitle?: string;
  boxClass: string;
  subtitleClass?: string;
  subtitleMono?: boolean;
  nameSize?: number;
}

/** A rounded card with a mono name and an optional subtitle line, centred. */
function DiagramNode({
  x,
  y,
  w,
  h,
  name,
  subtitle,
  boxClass,
  subtitleClass = "fill-muted-foreground",
  subtitleMono = false,
  nameSize = 13,
}: NodeProps) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g>
      <rect x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} rx={8} className={boxClass} />
      <text
        x={cx}
        y={subtitle ? cy - 9 : cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={nameSize}
        className="fill-foreground font-mono font-semibold"
      >
        {name}
      </text>
      {subtitle ? (
        <text
          x={cx}
          y={cy + 9}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={13}
          className={cn(subtitleClass, subtitleMono && "font-mono")}
        >
          {subtitle}
        </text>
      ) : null}
    </g>
  );
}

/** A free-standing caption; `y` is the centre of its 16px line. */
function Caption({
  x,
  y,
  anchor = "middle",
  className = "fill-muted-foreground",
  children,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontSize={13}
      className={className}
    >
      {children}
    </text>
  );
}

const plainBox = "fill-card stroke-border-strong";
const sdkBox = "fill-status-down-muted stroke-status-down";
const targetBox = "fill-surface-sunken stroke-border-strong";
const controlBox = "fill-primary-muted stroke-primary";

/** Arrow heads, one per tone; ids are per layout so a hidden SVG's markers
 *  are never the ones the visible one points at. */
function Markers({ layout }: { layout: Layout }) {
  return (
    <defs>
      {(Object.keys(headClass) as Tone[]).map((tone) => (
        <marker
          key={tone}
          id={markerId(layout, tone)}
          orient="auto"
          markerWidth={5}
          markerHeight={5}
          refX={2}
          refY={2}
          overflow="visible"
        >
          <path d="M0 0 L4 2 L0 4 Z" className={headClass[tone]} />
        </marker>
      ))}
    </defs>
  );
}

/** The small-caps label of the frame around the SDK and the service. */
function FrameLabel({ x, y, anchor }: { x: number; y: number; anchor: "start" | "end" }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontSize={10}
      letterSpacing="0.08em"
      className="fill-muted-foreground font-mono uppercase"
    >
      One process
    </text>
  );
}

export function MeshDiagram() {
  return (
    <div className="rounded-lg border border-border bg-surface-sunken p-6 max-nav:p-3">
      <WideDiagram />
      <TallDiagram />
    </div>
  );
}

function WideDiagram() {
  return (
    <svg
      role="img"
      aria-label={LABEL}
      viewBox="0 0 960 380"
      width="100%"
      data-layout="wide"
      className="mx-auto block h-auto w-full max-w-[960px] max-nav:hidden"
    >
      <Markers layout="wide" />

      {/* One process: the atropos SDK is compiled into the service under test. */}
      <rect x={552.5} y={100.5} width={383} height={167} rx={8} className={plainBox} />

      <Line x1={168} y1={184} x2={307} y2={184} tone="request" />
      <Line x1={456} y1={184} x2={563} y2={184} tone="request" />
      <Line x1={688} y1={184} x2={731} y2={184} tone="fault" />
      <Line x1={628} y1={64} x2={628} y2={143} tone="control" />
      <Line x1={548} y1={36} x2={96} y2={36} tone="control" arrow={false} />
      <Line x1={96} y1={36} x2={96} y2={143} tone="control" />
      <Line x1={384} y1={220} x2={384} y2={295} tone="request" />
      <Line x1={472} y1={328} x2={628} y2={328} tone="request" arrow={false} />
      <Line x1={628} y1={328} x2={628} y2={273} tone="request" />

      <DiagramNode
        x={24}
        y={148}
        w={144}
        h={72}
        name="zeus"
        subtitle="load generator"
        boxClass={plainBox}
      />
      <DiagramNode
        x={312}
        y={148}
        w={144}
        h={72}
        name="frontend"
        subtitle="edge service"
        boxClass={plainBox}
      />
      <DiagramNode
        x={568}
        y={148}
        w={120}
        h={72}
        name="atropos SDK"
        subtitle="+50 ms"
        boxClass={sdkBox}
        subtitleClass="fill-status-down"
        subtitleMono
      />
      <DiagramNode
        x={736}
        y={148}
        w={184}
        h={72}
        name="productcatalogservice"
        subtitle="service under test"
        nameSize={12}
        boxClass={targetBox}
      />
      <DiagramNode
        x={548}
        y={8}
        w={160}
        h={56}
        name="manteion"
        subtitle="control plane"
        boxClass={controlBox}
        subtitleClass="fill-mono"
      />
      <DiagramNode
        x={296}
        y={300}
        w={176}
        h={56}
        name="recommendationservice"
        nameSize={12}
        boxClass={plainBox}
      />

      <Caption x={240} y={164}>
        open-loop load
      </Caption>
      <Caption x={512} y={164}>
        direct call
      </Caption>
      <Caption x={96} y={236}>
        <tspan x={96}>browse p95 is </tspan>
        <tspan x={96} dy={16}>
          measured here
        </tspan>
      </Caption>
      <Caption x={322} y={16} className="fill-primary">
        starts and stops each load run
      </Caption>
      <Caption x={640} y={82} anchor="start" className="fill-primary">
        rules, long-polled by the SDK
      </Caption>
      <FrameLabel x={920} y={118} anchor="end" />
      <Caption x={484} y={348} anchor="start">
        a second path into the catalog
      </Caption>
    </svg>
  );
}

/** Two caption lines starting at (x, y), 16 units apart. */
function Caption2({
  x,
  y,
  anchor = "start",
  className,
  lines,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  className?: string;
  lines: [string, string];
}) {
  return (
    <Caption x={x} y={y} anchor={anchor} className={className}>
      <tspan x={x}>{lines[0]} </tspan>
      <tspan x={x} dy={16}>
        {lines[1]}
      </tspan>
    </Caption>
  );
}

/**
 * The vertical layout, top to bottom: manteion, zeus, frontend, then the
 * recommendation service's second path, then the one-process frame with the
 * SDK above the catalog. The control path to the SDK runs down the left edge.
 */
function TallDiagram() {
  const L: Layout = "tall";
  return (
    <svg
      role="img"
      aria-label={LABEL}
      viewBox="0 0 320 600"
      width="100%"
      data-layout="tall"
      className="mx-auto block h-auto w-full max-w-[420px] nav:hidden"
    >
      <Markers layout={L} />

      {/* One process: the atropos SDK is compiled into the service under test. */}
      <rect x={22.5} y={392.5} width={291} height={203} rx={8} className={plainBox} />

      {/* Control plane: manteion starts zeus, and the SDK long-polls its rules. */}
      <Line layout={L} x1={103} y1={60} x2={103} y2={95} tone="control" />
      <Line layout={L} x1={28} y1={34} x2={12} y2={34} tone="control" arrow={false} />
      <Line layout={L} x1={12} y1={34} x2={12} y2={448} tone="control" arrow={false} />
      <Line layout={L} x1={12} y1={448} x2={31} y2={448} tone="control" />

      {/* Request path: zeus to the frontend, then to the catalog two ways. */}
      <Line layout={L} x1={103} y1={156} x2={103} y2={195} tone="request" />
      <Line layout={L} x1={60} y1={256} x2={60} y2={415} tone="request" />
      <Line layout={L} x1={160} y1={256} x2={160} y2={285} tone="request" />
      <Line layout={L} x1={300} y1={334} x2={300} y2={515} tone="request" />
      <Line layout={L} x1={101} y1={476} x2={101} y2={515} tone="fault" />

      <DiagramNode
        x={28}
        y={8}
        w={150}
        h={52}
        name="manteion"
        subtitle="control plane"
        boxClass={controlBox}
        subtitleClass="fill-mono"
      />
      <DiagramNode
        x={28}
        y={100}
        w={150}
        h={56}
        name="zeus"
        subtitle="load generator"
        boxClass={plainBox}
      />
      <DiagramNode
        x={28}
        y={200}
        w={150}
        h={56}
        name="frontend"
        subtitle="edge service"
        boxClass={plainBox}
      />
      <DiagramNode
        x={116}
        y={290}
        w={196}
        h={44}
        name="recommendationservice"
        nameSize={12}
        boxClass={plainBox}
      />
      <DiagramNode
        x={36}
        y={420}
        w={130}
        h={56}
        name="atropos SDK"
        subtitle="+50 ms"
        boxClass={sdkBox}
        subtitleClass="fill-status-down"
        subtitleMono
      />
      <DiagramNode
        x={36}
        y={520}
        w={268}
        h={56}
        name="productcatalogservice"
        subtitle="service under test"
        nameSize={12}
        boxClass={targetBox}
      />

      <Caption2
        x={115}
        y={70}
        className="fill-primary"
        lines={["starts and stops", "each load run"]}
      />
      <Caption2 x={190} y={120} lines={["browse p95 is", "measured here"]} />
      <Caption x={115} y={177} anchor="start">
        open-loop load
      </Caption>
      <Caption x={68} y={376} anchor="start">
        direct call
      </Caption>
      <Caption2 x={290} y={352} anchor="end" lines={["a second path", "into the catalog"]} />
      <FrameLabel x={306} y={586} anchor="end" />
      <Caption2
        x={176}
        y={440}
        className="fill-primary"
        lines={["rules, long-polled", "by the SDK"]}
      />
    </svg>
  );
}
