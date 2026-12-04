import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ControlCentreNote, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";

export const Route = createFileRoute("/integrations")({
  head: () => pageHead("Integrations", "Connected services, permissions, sync health and revocation."),
  loader: ({ context }) => ensure(context.queryClient, "integrations"),
  component: Integrations,
});

function Integrations() {
  const list = useList("integrations");
  return (
    <div>
      <PageHeader title="Integrations" description="Nothing is shown as connected unless it really is. Right now, nothing is connected." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((i) => (
        <Panel key={i.id} title={i.name} description={i.category} action={<Pill dot>Not connected</Pill>}>
          <div className="grid gap-3 p-4 text-sm"><p className="text-muted-foreground">{i.description}</p>
            <div><div className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Permissions it would ask for</div><div className="flex flex-wrap gap-1">{i.scopesRequired.map((s) => <Pill key={s}>{s}</Pill>)}</div></div>
            <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Last sync: never</span>
              {i.adminOnly ? <span>Connected by admins in Control Centre</span> : <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction(`Connect ${i.name}`)}>Connect</Button>}</div></div>
        </Panel>))}</div>
      <div className="mt-6"><ControlCentreNote items={["Company-wide connections", "Scope review & revocation", "Sync failure monitoring", "Credential rotation"]} /></div>
    </div>
  );
}
