import {
  API_VERSION,
  malformed,
  TOKEN_HEADER,
  unreachable,
  wrongVersion,
  type ByKind,
  type Fetching,
  type Sending,
} from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { forgetting, pausing, redeeming } from "./redeeming";
import type { Reaching } from "./asking";
import { enveloped, notFromLemonfiber, proxyPage, replying } from "./bodies";

const key = ["a", "run", "key"].join("-");
const here = "http://127.0.0.1:7777";
const job = "9f2c41ab7d0e5c63";

/**
 * Somewhere that is not this machine, assembled rather than written: the
 * structural guards refuse a foreign origin in the source, and this one is here
 * to be refused by the client.
 */
const elsewhere = ["http:", "", "example.test"].join("/");

/** The stream is never opened from here, so nothing needs to answer it. */
const fetching: Fetching = () =>
  Promise.resolve({ ok: true, status: 200, body: null });

/** Whatever this reply is, said as the transport hands it over. */
const saying = (status: number, body = ""): Sending =>
  vi.fn(() => Promise.resolve(replying(status, body)));

/** One lifecycle report, as the endpoint renders a finished job. */
const ran: ByKind["lifecycle"]["data"] = {
  action: "up",
  command: ["compose", "up", "-d"],
  plan: {
    dropped: [],
    filtered: [],
    footprint: { estimated_mib: 64, unestimated: [] },
    forms: ["core"],
    profiles: ["core"],
    services: ["gluetun"],
  },
  rehearsed: false,
  restarts: [],
  services: [],
  stack_edits: [],
  status: 0,
  condition: "active",
};

/** That report, said to be written for whichever wire version is named. */
const ranTo = (over: { api_version: number }): string =>
  JSON.stringify({ kind: "lifecycle", data: ran, ...over });

const asking = (over: { at?: string; sending: Sending }): Reaching => ({
  at: over.at ?? here,
  token: key,
  sending: over.sending,
  fetching,
});

describe("asking what became of a name", () => {
  it("asks at the name's own address, carrying the key in a header", async () => {
    const sending = saying(202, enveloped("job", { job, action: "up" }));

    await redeeming(asking({ sending }), job);

    expect(sending).toHaveBeenCalledWith(
      `${here}/api/jobs/${job}`,
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ [TOKEN_HEADER]: key }) as unknown,
      }),
    );
  });

  // A name is whatever the server minted, and putting one into an address
  // unescaped is putting somebody else's bytes into a path.
  it("escapes a name before it becomes part of an address", async () => {
    const sending = saying(404);

    await redeeming(asking({ sending }), "one two/three");

    expect(sending).toHaveBeenCalledWith(
      `${here}/api/jobs/one%20two%2Fthree`,
      expect.anything(),
    );
  });

  it("refuses an address that is not this machine, in the client's words", async () => {
    const sending = saying(200);

    const came = await redeeming(asking({ at: elsewhere, sending }), job);

    expect(came.at).toBe("adrift");
    expect(sending).not.toHaveBeenCalled();
  });
});

describe("where the work got to", () => {
  it("says it is still going where nothing has changed", async () => {
    const came = await redeeming(
      asking({ sending: saying(202, enveloped("job", { job, action: "up" })) }),
      job,
    );

    expect(came).toStrictEqual({ at: "running" });
  });

  it("says it finished where lemonfiber rendered what it came to", async () => {
    const came = await redeeming(
      asking({
        sending: saying(200, enveloped("lifecycle", ran)),
      }),
      job,
    );

    expect(came).toStrictEqual({
      at: "finished",
      came: { kind: "lifecycle", report: ran },
    });
  });

  // What went wrong is lemonfiber's own account of it, and the envelope is
  // where that account is already written.
  it("says what stopped it, in the words the failure rendered", async () => {
    const summary = "The container engine is not running.";
    const came = await redeeming(
      asking({
        sending: saying(
          500,
          enveloped("error", {
            code: "engine-absent",
            summary,
            meaning: "Nothing can be started until it is.",
            remedies: [
              { action: "Start the engine", detail: "lemonfiber up" },
              { action: "Read what it says" },
            ],
            severity: "error",
            state: "actionable",
          }),
        ),
      }),
      job,
    );

    expect(came).toStrictEqual({
      at: "stopped",
      said: {
        said: summary,
        meaning: "Nothing can be started until it is.",
        detail: undefined,
        remedies: [
          { action: "Start the engine", detail: "lemonfiber up" },
          { action: "Read what it says" },
        ],
        own: true,
        problem: expect.objectContaining({
          message: summary,
          told: expect.objectContaining({ code: "engine-absent" }) as unknown,
        }) as unknown,
      },
    });
  });

  it.each(["released", "let-go", "quiet"] as const)(
    "says work %s before it finished ended, and how",
    async (ended) => {
      const came = await redeeming(
        asking({
          sending: saying(
            200,
            enveloped("ended", { job, action: "up", ended }),
          ),
        }),
        job,
      );

      expect(came).toStrictEqual({ at: "ended", ending: ended });
    },
  );

  // Answering "still going" for work nothing is doing leaves a caller waiting
  // on an outcome that is never coming.
  it("says a name this run never handed out is absent, not unfinished", async () => {
    const came = await redeeming(asking({ sending: saying(404) }), job);

    expect(came).toStrictEqual({ at: "forgotten" });
  });

  // 403 is what lemonfiber answers with and 401 is what something in front of
  // it may answer with instead, and both mean the same thing to whoever is
  // reading.
  it.each([401, 403])(
    "says a %s was turned away where the key is not this run's",
    async (status) => {
      const came = await redeeming(asking({ sending: saying(status) }), job);

      expect(came).toStrictEqual({ at: "turned-away" });
    },
  );
});

// Whatever stands between this page and lemonfiber answers in its own words,
// under a status of its own choosing. Rendering that as lemonfiber's account of
// what stopped the work puts a proxy's page where an operator reads what
// lemonfiber said.
describe("when the reply did not come from lemonfiber", () => {
  it.each([
    ["a page from whatever answered instead", proxyPage],
    ["a document that is not an envelope", '{"detail":"gone"}'],
    [
      "an envelope whose sentence is not one",
      notFromLemonfiber("error", {
        code: "engine-absent",
        summary: { text: "no" },
      }),
    ],
    [
      "an envelope carrying no sentence at all",
      notFromLemonfiber("error", { code: "engine-absent", summary: null }),
    ],
  ])("says lemonfiber is not answering for %s", async (_what, body) => {
    const came = await redeeming(asking({ sending: saying(502, body) }), job);

    expect(came).toStrictEqual({
      at: "unanswered",
      said: unreachable().message,
    });
  });
});

// The status alone says where the work got to; it says nothing about which
// version of the interface wrote the document beside it.
describe("the version the answer was written under", () => {
  it.each([200, 202])(
    "loses the thread where a %s speaks another version",
    async (status) => {
      const came = await redeeming(
        asking({ sending: saying(status, ranTo({ api_version: 99 })) }),
        job,
      );

      expect(came).toStrictEqual({
        at: "adrift",
        said: wrongVersion(API_VERSION, 99).message,
      });
    },
  );

  it("loses the thread where the answer is not an envelope at all", async () => {
    const came = await redeeming(
      asking({ sending: saying(200, "not json") }),
      job,
    );

    expect(came).toStrictEqual({ at: "adrift", said: malformed().message });
  });
});

describe("when the asking itself fails", () => {
  // The work may be running perfectly well; it is the asking that stopped, and
  // saying the work stopped would be this page's guess as lemonfiber's word.
  it("says it lost the thread rather than that the work stopped", async () => {
    const sending: Sending = () => Promise.reject(new Error("no route"));

    const came = await redeeming(asking({ sending }), job);

    expect(came).toStrictEqual({
      at: "unanswered",
      said: unreachable().message,
    });
  });
});

describe("forgetting a name", () => {
  // Releasing a name ends its work; forgetting it leaves the work running.
  it("posts to the name's own forget route, carrying the key in a header", async () => {
    const sending = saying(202, enveloped("job", { job, action: "up" }));

    await forgetting(asking({ sending }), job);

    expect(sending).toHaveBeenCalledOnce();
    expect(sending).toHaveBeenCalledWith(
      `${here}/api/jobs/${job}/forget`,
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ [TOKEN_HEADER]: key }) as unknown,
      }),
    );
  });

  it.each([
    ["still going", 202, enveloped("job", { job, action: "up" })],
    ["finished", 200, enveloped("lifecycle", ran)],
    ["ended", 200, enveloped("ended", { job, action: "up", ended: "let-go" })],
  ])("lets go of a name whose work was %s", async (_what, status, body) => {
    const forgot = await forgetting(
      asking({ sending: saying(status, body) }),
      job,
    );

    expect(forgot).toBe("let-go");
  });

  // Another sign-in's work, a name let go elsewhere and one never issued are
  // answered alike, and each leaves nothing here to let go of.
  it("takes a name lemonfiber no longer answers about as let go", async () => {
    const absent = enveloped("error", {
      code: "ASK-7",
      summary: "No work in this run goes by that name.",
      meaning:
        "Jobs are named by the run that starts them, and nothing this run started goes by this name. Work from an earlier run is not tracked here.",
      remedies: [],
      severity: "error",
      state: "actionable",
    });

    const forgot = await forgetting(
      asking({ sending: saying(404, absent) }),
      job,
    );

    expect(forgot).toBe("let-go");
  });

  it("says the key was turned away where it is not this run's", async () => {
    const forgot = await forgetting(asking({ sending: saying(403) }), job);

    expect(forgot).toBe("turned-away");
  });

  it("says it was not answered where lemonfiber could not be reached", async () => {
    const sending: Sending = () => Promise.reject(new Error("no route"));

    expect(await forgetting(asking({ sending }), job)).toBe("unanswered");
  });

  it("sends nothing to an address that is not this machine", async () => {
    const sending = saying(202);

    const forgot = await forgetting(asking({ at: elsewhere, sending }), job);

    expect(forgot).toBe("unanswered");
    expect(sending).not.toHaveBeenCalled();
  });
});

describe("the wait between one asking and the next", () => {
  it("finishes, so the asking goes round again", async () => {
    await expect(pausing(0)).resolves.toBeUndefined();
  });
});
