import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { navGroups, canSee } from "@/lib/navigation";
import { callFn } from "@/lib/services/api";
import { useMe } from "./session";

type Hit = { type: string; id: string; title: string; subtitle: string | null; href: string };
const GROUP_LABEL: Record<string, string> = {
  client: "Clients",
  project: "Projects",
  task: "Tasks",
  deal: "Deals",
  lead: "Leads",
  invoice: "Invoices",
  document: "Documents",
  meeting: "Meetings",
  ticket: "Tickets",
};

/** Global search. Results come from `search_records`, which runs as the user: RLS decides what can be found. */
export function CommandPalette({
  open,
  setOpen,
}: {
  open: boolean;
  setOpen: (o: boolean) => void;
}) {
  const navigate = useNavigate();
  const { can } = useMe();
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open, setOpen]);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(term.trim()), 200);
    return () => window.clearTimeout(t);
  }, [term]);

  const search = useQuery({
    queryKey: ["fn", "search", debounced],
    queryFn: () => callFn<Hit[]>("search_records", { q: debounced }),
    enabled: open && debounced.length >= 2,
    staleTime: 15_000,
  });
  const hits = search.data ?? [];
  const groups = [...new Set(hits.map((h) => h.type))];
  const go = (to: string) => {
    setOpen(false);
    setTerm("");
    void navigate({ href: to });
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
      <CommandInput
        placeholder="Search clients, projects, tasks, documents…"
        value={term}
        onValueChange={setTerm}
      />
      <CommandList>
        {debounced.length >= 2 && !search.isFetching && !search.isError && hits.length === 0 && (
          <CommandEmpty>No matching records you have access to.</CommandEmpty>
        )}
        {search.isFetching && (
          <div className="flex items-center gap-2 px-4 py-3 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> Searching…
          </div>
        )}
        {search.isError && (
          <div className="px-4 py-3 text-xs text-destructive">
            Search is unavailable: {search.error.message}
          </div>
        )}
        {groups.map((g) => (
          <CommandGroup key={g} heading={GROUP_LABEL[g] ?? g}>
            {hits
              .filter((h) => h.type === g)
              .map((h) => (
                <CommandItem
                  key={`${h.type}-${h.id}`}
                  value={`${h.type}-${h.id}`}
                  onSelect={() => go(h.href)}
                >
                  {h.title}
                  {h.subtitle && (
                    <span className="ml-auto text-xs text-muted-foreground">{h.subtitle}</span>
                  )}
                </CommandItem>
              ))}
          </CommandGroup>
        ))}
        {groups.length > 0 && <CommandSeparator />}
        <CommandGroup heading="Go to">
          {navGroups
            .flatMap((g) => g.items)
            .filter((i) => canSee(i, can))
            .filter(
              (i) =>
                !term ||
                `${i.label} ${i.keywords ?? ""}`.toLowerCase().includes(term.toLowerCase()),
            )
            .map((i) => (
              <CommandItem key={i.to} value={`nav-${i.to}`} onSelect={() => go(i.to)}>
                <i.icon className="mr-2 size-4" />
                {i.label}
              </CommandItem>
            ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
