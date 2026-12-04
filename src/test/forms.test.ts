import { describe, expect, it } from "vitest";
import { toCsv, toInitial, toPayload, type FieldSpec } from "@/components/workos/action-dialog";
import { leadsFromCsv, parseCsv, MAX_IMPORT_ROWS } from "@/components/workos/import-leads";

const fields: FieldSpec[] = [
  { name: "title", label: "Title", type: "text", required: true },
  { name: "total", label: "Total", type: "money", required: true },
  { name: "hours", label: "Hours", type: "number", min: 0, max: 10 },
  { name: "tags", label: "Tags", type: "tags" },
  { name: "email", label: "Email", type: "email" },
  { name: "flag", label: "Flag", type: "checkbox" },
  { name: "ids", label: "People", type: "refs", resource: "people" },
];

describe("form → RPC payload", () => {
  it("converts typed values and money to minor units", () => {
    const v = toInitial(fields, {});
    Object.assign(v, {
      title: "  Retainer ",
      total: { amount: "1 234,50", currency: "USD" },
      hours: "2.5",
      tags: "a, b ,,c",
      email: "x@y.co",
      flag: true,
      ids: ["u1"],
    });
    expect(toPayload(fields, v)).toEqual({
      payload: {
        title: "Retainer",
        total: { amountMinor: 123450, currency: "USD" },
        hours: 2.5,
        tags: ["a", "b", "c"],
        email: "x@y.co",
        flag: true,
        ids: ["u1"],
      },
    });
  });
  it("omits empty optional fields so backend defaults apply", () => {
    const v = toInitial(fields, {});
    Object.assign(v, { title: "x", total: { amount: "1", currency: "ZAR" } });
    const r = toPayload(fields, v);
    expect("payload" in r && r.payload).toEqual({
      title: "x",
      total: { amountMinor: 100, currency: "ZAR" },
      flag: false,
    });
  });
  it("reports required, range, email and money errors instead of sending", () => {
    const v = toInitial(fields, {});
    Object.assign(v, { hours: "11", email: "nope", total: { amount: "12.345", currency: "ZAR" } });
    const r = toPayload(fields, v);
    expect("errors" in r && r.errors).toEqual({
      title: "Required.",
      total: "Enter a valid amount, e.g. 1250.00",
      hours: "Must be at most 10.",
      email: "Enter a valid email address.",
    });
  });
  it("rejects negative money", () => {
    const v = toInitial(fields, { title: "x" });
    v["total"] = { amount: "-5", currency: "ZAR" };
    expect("errors" in toPayload(fields, v)).toBe(true);
  });
  it("prefills Money and arrays from records", () => {
    const v = toInitial(fields, { total: { amountMinor: 50, currency: "EUR" }, tags: ["a", "b"] });
    expect(v["total"]).toEqual({ amount: "0.50", currency: "EUR" });
    expect(v["tags"]).toBe("a, b");
  });
});

describe("CSV", () => {
  it("parses quoted fields, escaped quotes and CRLF", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });
  it("maps lead rows by header and skips rows without a name", () => {
    const r = leadsFromCsv("\uFEFFName,Company,Email\nAda,Acme,ada@acme.io\n,NoName,\n");
    expect(r.leads).toEqual([{ name: "Ada", company: "Acme", email: "ada@acme.io" }]);
    expect(r.problems).toEqual(["Row 3: missing name — skipped."]);
  });
  it("refuses files without a name column", () => {
    expect(leadsFromCsv("company\nAcme").leads).toEqual([]);
  });
  it("caps an import at the maximum row count", () => {
    const rows = Array.from({ length: MAX_IMPORT_ROWS + 5 }, (_, i) => `L${i}`).join("\n");
    const r = leadsFromCsv(`name\n${rows}`);
    expect(r.leads).toHaveLength(MAX_IMPORT_ROWS);
    expect(r.problems[0]).toMatch(/first 500/);
  });
  it("neutralises spreadsheet formulas on export but keeps negative numbers", () => {
    const csv = toCsv([{ a: '=HYPERLINK("x")', b: -12.5, c: "plain, text" }]);
    expect(csv).toBe('a,b,c\n"\'=HYPERLINK(""x"")",-12.5,"plain, text"');
  });
});
