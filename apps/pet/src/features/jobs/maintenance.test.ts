import { describe, expect, it, vi } from "vitest";
import { MAX_BATCHES, runMaintenance } from "./maintenance";

const steps = (over: Partial<Parameters<typeof runMaintenance>[0]> = {}) => ({
  tidy: vi.fn(async () => 2),
  refunds: vi.fn(async () => 0),
  emails: vi.fn(async () => 0),
  ...over,
});

describe("scheduled maintenance", () => {
  it("expires, then refunds, then emails, in that order", async () => {
    const order: string[] = [];
    const s = steps({
      tidy: vi.fn(async () => (order.push("tidy"), 1)),
      refunds: vi.fn(async () => (order.push("refunds"), 0)),
      emails: vi.fn(async () => (order.push("emails"), 0)),
    });
    expect(await runMaintenance(s, Number.POSITIVE_INFINITY)).toEqual({ expired: 1, refunded: 0, emailed: 0, errors: [] });
    expect(order).toEqual(["tidy", "refunds", "emails"]);
  });

  it("keeps taking batches until one comes back empty", async () => {
    const batches = [20, 20, 3, 0];
    const s = steps({ refunds: vi.fn(async () => batches.shift() ?? 0) });
    expect((await runMaintenance(s, Number.POSITIVE_INFINITY)).refunded).toBe(43);
    expect(s.refunds).toHaveBeenCalledTimes(4);
  });

  it("stops at the batch limit and at the deadline", async () => {
    const s = steps({ emails: vi.fn(async () => 1) });
    expect((await runMaintenance(s, Number.POSITIVE_INFINITY)).emailed).toBe(MAX_BATCHES);
    let t = 0;
    const late = steps({ emails: vi.fn(async () => 1) });
    expect((await runMaintenance(late, 2, () => t++)).emailed).toBe(1);
  });

  it("still sends refunds and emails when expiring fails", async () => {
    const s = steps({ tidy: vi.fn(async () => Promise.reject(new Error("db down"))), emails: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0) });
    const r = await runMaintenance(s, Number.POSITIVE_INFINITY);
    expect(r).toMatchObject({ expired: 0, emailed: 1, errors: ["tidy: db down"] });
    expect(s.refunds).toHaveBeenCalled();
  });
});
