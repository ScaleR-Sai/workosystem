import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { navGroups, canSee } from "@/lib/navigation";
import { clients, projects, tasks, documents, invoices, meetings } from "@/lib/services/fixtures";
import { useSession } from "./session";

/** Global search. Results come from records the current role may see; the backend search API must enforce the same rule. */
export function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (o: boolean) => void }) {
  const navigate = useNavigate();
  const { role } = useSession();
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(!open); } };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open, setOpen]);
  const go = (to: string, label: string) => { setOpen(false); setRecent((r) => [label, ...r.filter((x) => x !== label)].slice(0, 4)); void navigate({ to }); };
  const isClient = role === "client";
  const finance = role === "admin" || role === "c_suite" || role === "finance_ops_director";
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search clients, projects, tasks, documents…" />
      <CommandList>
        <CommandEmpty>No matching records you have access to.</CommandEmpty>
        {recent.length > 0 && <CommandGroup heading="Recent">{recent.map((r) => <CommandItem key={r} value={`recent ${r}`}>{r}</CommandItem>)}</CommandGroup>}
        <CommandGroup heading="Go to">
          {navGroups.flatMap((g) => g.items).filter((i) => canSee(i, role)).map((i) => (
            <CommandItem key={i.to} value={`${i.label} ${i.keywords ?? ""}`} onSelect={() => go(i.to, i.label)}><i.icon className="mr-2 size-4" />{i.label}</CommandItem>
          ))}
        </CommandGroup>
        {!isClient && <>
          <CommandSeparator />
          <CommandGroup heading="Clients">{clients.filter((c) => c.status !== "archived").map((c) => <CommandItem key={c.id} value={`client ${c.name}`} onSelect={() => go(`/clients/${c.id}`, c.name)}>{c.name}<span className="ml-auto text-xs text-muted-foreground">{c.industry}</span></CommandItem>)}</CommandGroup>
          <CommandGroup heading="Projects">{projects.map((p) => <CommandItem key={p.id} value={`project ${p.name}`} onSelect={() => go("/projects", p.name)}>{p.name}</CommandItem>)}</CommandGroup>
          <CommandGroup heading="Tasks">{tasks.filter((t) => t.state !== "done").map((t) => <CommandItem key={t.id} value={`task ${t.title}`} onSelect={() => go("/tasks", t.title)}>{t.title}</CommandItem>)}</CommandGroup>
          <CommandGroup heading="Meetings">{meetings.map((m) => <CommandItem key={m.id} value={`meeting ${m.title}`} onSelect={() => go("/meetings", m.title)}>{m.title}</CommandItem>)}</CommandGroup>
          {finance && <CommandGroup heading="Invoices">{invoices.map((i) => <CommandItem key={i.id} value={`invoice ${i.number}`} onSelect={() => go("/finance", i.number)}>{i.number}</CommandItem>)}</CommandGroup>}
        </>}
        <CommandGroup heading="Documents">{documents.filter((d) => !isClient || d.access === "client_shared").map((d) => <CommandItem key={d.id} value={`doc ${d.title}`} onSelect={() => go("/documents", d.title)}>{d.title}</CommandItem>)}</CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
