import { afterEach, describe, expect, it, vi } from "vitest";
import { forwardPublic } from "@/lib/api-bridge";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const request = new Request("https://site.test/api/w/meera-and-dev/rsvp", { method: "POST", headers: { "x-forwarded-for": "1.2.3.4" } });
const send = () => forwardPublic(request, "/weddings/meera-and-dev/rsvp", { method: "POST", body: "{}" });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("forwardPublic", () => {
  it("sends the visitor's address with the shared secret, and a time limit", async () => {
    vi.stubEnv("API_PROXY_SECRET", "s3cret");
    const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetch);
    expect((await send()).status).toBe(201);
    const init = fetch.mock.calls[0][1];
    expect(init.headers).toMatchObject({ "X-Forwarded-For": "1.2.3.4", "X-Proxy-Secret": "s3cret" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends no secret header when none is set", async () => {
    vi.stubEnv("API_PROXY_SECRET", "");
    const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetch);
    await send();
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty("X-Proxy-Secret");
  });

  it("answers with a plain message when the API takes too long", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    const res = await send();
    expect(res.status).toBe(502);
    expect((await res.json()).detail).toMatch(/try again/i);
  });
});
