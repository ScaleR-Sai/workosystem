import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ControlCentreNote,
  PageHeader,
  Panel,
  Pill,
  type Tone,
} from "@/components/workos/primitives";
import { ActionDialog, Unavailable } from "@/components/workos/action-dialog";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { relativeTime, type IntegrationStatus } from "@/contracts";
import { controlCentre } from "@/lib/navigation";

export const Route = createFileRoute("/integrations")({
  head: () =>
    pageHead("Integrations", "Connected services, permissions, sync health and revocation."),
  loader: ({ context }) => ensure(context.queryClient, "integrations"),
  component: Integrations,
});
const tone: Record<IntegrationStatus, Tone> = {
  not_configured: "neutral",
  not_connected: "neutral",
  connected: "success",
  expiring: "warning",
  failed: "danger",
  revoked: "neutral",
};

function Integrations() {
  const list = useList("integrations");
  const { can } = useMe();
  const connected = list.filter((i) => i.status === "connected").length;
  return (
    <div>
      <PageHeader
        title="Integrations"
        description={`Nothing is shown as connected unless it really is. ${connected} of ${list.length} connected.`}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((i) => (
          <Panel
            key={i.id}
            title={i.name}
            description={i.category}
            action={
              <Pill tone={tone[i.status]} dot>
                {i.status.replace("_", " ")}
              </Pill>
            }
          >
            <div className="grid gap-3 p-4 text-sm">
              <p className="text-muted-foreground">{i.description}</p>
              <div>
                <div className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                  {i.status === "connected"
                    ? "Permissions granted"
                    : "Permissions it would ask for"}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(i.status === "connected" ? i.scopesGranted : i.scopesRequired).map((s) => (
                    <Pill key={s}>{s}</Pill>
                  ))}
                </div>
              </div>
              {i.dependentModules.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  Used by: {i.dependentModules.join(", ")}
                </div>
              )}
              {i.lastError && <p className="text-xs text-destructive">Last error: {i.lastError}</p>}
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Last sync:{" "}
                  {i.lastSuccessfulSyncAt ? relativeTime(i.lastSuccessfulSyncAt, now()) : "never"}
                  {i.credentialExpiresAt &&
                    ` · expires ${relativeTime(i.credentialExpiresAt, now())}`}
                </span>
                {i.status === "connected" || i.status === "expiring" || i.status === "failed" ? (
                  can("integrations.revoke") && (
                    <ActionDialog
                      fn="revoke_integration"
                      title={`Revoke ${i.name}`}
                      destructive
                      description={`Stops all syncing and deletes the stored credential reference. Modules that depend on it (${i.dependentModules.join(", ") || "none"}) fall back to manual operation.`}
                      fixed={{ id: i.id }}
                      invalidates={["integrations"]}
                      success="Integration revoked"
                      submitLabel="Revoke"
                      fields={[{ name: "reason", label: "Reason", type: "text", required: true }]}
                      trigger={
                        <Button size="sm" variant="outline" className="h-7">
                          Revoke
                        </Button>
                      }
                    />
                  )
                ) : i.provider === "tbd" ? (
                  <Unavailable reason="A provider hasn't been chosen for this yet. Once Scale-R picks one and supplies credentials, an administrator connects it in the Control Centre.">
                    <Button size="sm" variant="outline" className="h-7">
                      Connect
                    </Button>
                  </Unavailable>
                ) : (
                  <Unavailable
                    reason={`Connecting ${i.name} needs OAuth app credentials that haven't been supplied yet. An administrator connects it${controlCentre ? " in the Control Centre" : ""} once they are configured.`}
                  >
                    <Button size="sm" variant="outline" className="h-7">
                      Connect
                    </Button>
                  </Unavailable>
                )}
              </div>
            </div>
          </Panel>
        ))}
      </div>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Company-wide connections",
            "Scope review & revocation",
            "Sync failure monitoring",
            "Credential rotation",
          ]}
        />
      </div>
    </div>
  );
}
