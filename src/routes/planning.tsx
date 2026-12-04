import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar, Bar, EmptyState, PageHeader, Panel, Pill } from "@/components/workos/primitives";
import { ActionDialog, type FieldSpec } from "@/components/workos/action-dialog";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate, type Objective } from "@/contracts";

export const Route = createFileRoute("/planning")({
  head: () =>
    pageHead("Planning", "Strategic objectives, department plans, initiatives and review cycles."),
  loader: ({ context }) => ensure(context.queryClient, "objectives", "people"),
  component: Planning,
});

/** Measures are edited as lines of "label | current | target | unit". */
const measuresToText = (ms: Objective["measures"]) =>
  ms.map((m) => `${m.label} | ${m.current} | ${m.target} | ${m.unit}`).join("\n");
function textToMeasures(t: unknown) {
  return String(t ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [label = "", current = "0", target = "0", unit = ""] = l
        .split("|")
        .map((x) => x.trim());
      return { label, current: Number(current) || 0, target: Number(target) || 0, unit };
    });
}

function objFields(objs: Objective[], self?: string): FieldSpec[] {
  return [
    { name: "title", label: "Objective", type: "text", required: true },
    {
      name: "level",
      label: "Level",
      type: "select",
      required: true,
      options: [
        { value: "company", label: "Company" },
        { value: "department", label: "Department" },
        { value: "initiative", label: "Initiative" },
      ],
    },
    {
      name: "parentId",
      label: "Contributes to",
      type: "select",
      options: objs.filter((o) => o.id !== self).map((o) => ({ value: o.id, label: o.title })),
    },
    {
      name: "period",
      label: "Period",
      type: "text",
      required: true,
      placeholder: "e.g. FY2027 H1",
    },
    { name: "ownerId", label: "Owner", type: "ref", resource: "people" },
    { name: "nextReview", label: "Next review", type: "date" },
    {
      name: "measures",
      label: "Measures",
      type: "textarea",
      hint: "One per line: label | current | target | unit — e.g. Monthly revenue | 120 | 200 | k",
    },
  ];
}

function Planning() {
  const obj = useList("objectives");
  const ordered = [...obj.filter((o) => !o.parentId), ...obj.filter((o) => o.parentId)];
  return (
    <div>
      <PageHeader
        title="Business planning"
        description="Company objectives cascade into department plans and initiatives. Progress is the average of each measure towards its target."
        actions={
          <ActionDialog
            fn="upsert_objective"
            title="New objective"
            permission="planning.manage"
            invalidates={["objectives"]}
            success="Objective created"
            initial={{ level: "company" }}
            fields={objFields(obj)}
            transform={(p) => ({ ...p, measures: textToMeasures(p["measures"]) })}
            trigger={<Button size="sm">New objective</Button>}
          />
        }
      />
      {obj.length === 0 && (
        <Panel>
          <EmptyState
            title="No objectives yet"
            body="Set company objectives first, then cascade department plans and initiatives under them."
          />
        </Panel>
      )}
      <div className="grid gap-4">
        {ordered.map((o) => (
          <Panel
            key={o.id}
            className={
              o.level === "department"
                ? "ml-0 md:ml-8"
                : o.level === "initiative"
                  ? "ml-0 md:ml-16"
                  : ""
            }
            title={o.title}
            description={`${o.period}${o.nextReview ? ` · next review ${formatDate(o.nextReview)}` : ""}`}
            action={
              <div className="flex items-center gap-2">
                <Pill tone="brand">{o.level}</Pill>
                <Avatar id={o.ownerId} />
                <ActionDialog
                  fn="upsert_objective"
                  title={`Edit ${o.title}`}
                  permission="planning.manage"
                  fixed={{ id: o.id }}
                  invalidates={["objectives"]}
                  success="Objective updated"
                  initial={{ ...o, measures: measuresToText(o.measures) }}
                  fields={objFields(obj, o.id)}
                  transform={(p) => ({ ...p, measures: textToMeasures(p["measures"]) })}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      Edit
                    </Button>
                  }
                />
              </div>
            }
          >
            <div className="grid gap-3 p-4 md:grid-cols-[200px_minmax(0,1fr)]">
              <div>
                <div className="tabular text-2xl font-semibold">{o.progress}%</div>
                <Bar value={o.progress} />
              </div>
              <ul className="grid gap-2 text-sm">
                {o.measures.length === 0 && (
                  <li className="text-xs text-muted-foreground">No measures yet.</li>
                )}
                {o.measures.map((m) => (
                  <li key={m.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <span>{m.label}</span>
                    <span className="tabular">
                      {m.current}
                      {m.unit} / {m.target}
                      {m.unit}
                    </span>
                    <div className="col-span-2">
                      <Bar value={m.target ? (m.current / m.target) * 100 : 0} tone="success" />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
