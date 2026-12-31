import { screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  held,
  moment,
  services,
  stack,
  unavailable,
  controls,
} from "./fixture";
import { wordFor } from "../lib/state";
import { everyServiceState, stateOfService } from "../lib/serving";
import * as m from "../paraglide/messages.js";
import { answered, read, board, changed } from "./Dashboard.testing";
import { enterer, keyEntered } from "./enterings";

describe("the programs", () => {
  const panel = (): HTMLElement =>
    screen.getByRole("region", { name: m.panel_programs() });

  it("names every service the reading gives", () => {
    board({ programs: read, read: answered });
    for (const service of services) {
      expect(screen.getByText(service.name)).toBeInTheDocument();
    }
  });

  it.each(everyServiceState)("tags a service that is %s", (state) => {
    board({
      programs: {
        ok: true,
        value: {
          ...stack,
          services: [
            {
              id: "one",
              name: "One",
              state,
              describes: "Does the one job this fixture is about",
              criticality: "core",
              profile: "core",
              forms: ["core"],
              depends_on: [],
            },
          ],
        },
      },
    });
    expect(
      screen.getAllByText(wordFor(stateOfService(state))).length,
    ).toBeGreaterThan(0);
  });

  it("says plainly when nothing has reported in", () => {
    board({ programs: { ok: true, value: { ...stack, services: [] } } });
    expect(screen.getByText(m.programs_none())).toBeInTheDocument();
  });

  it("says in the source's own words why it could not be asked", () => {
    board({
      programs: {
        ok: false,
        problem: { kind: "unreachable", message: "Nothing answered." },
      },
    });
    expect(panel()).toHaveTextContent("Nothing answered.");
  });

  /** The row the table draws for one service, found by its name. */
  const row = (name: string): HTMLElement =>
    within(panel())
      .getAllByRole("row")
      .find((one) => within(one).queryByText(name) !== null) ??
    expect.fail(`no row names ${name}`);

  /** Where the panel lists what the forms left out, found by its heading. */
  const leftOut = (): HTMLElement =>
    screen.getByText(m.programs_left_out()).parentElement ??
    expect.fail("the heading stands on its own");

  it("names the forms running, in the stack's own words", () => {
    board({ programs: read, read: answered });

    expect(panel()).toHaveTextContent(m.programs_forms_running());
    const running = within(panel()).getAllByRole("list")[0];
    expect(running).toHaveTextContent("Core");
    expect(running).toHaveTextContent("Media");
    expect(panel()).not.toHaveTextContent(m.programs_forms_none());
  });

  it("says so where no form is running", () => {
    board({
      programs: { ok: true, value: { ...stack, active_forms: [] } },
    });
    expect(panel()).toHaveTextContent(m.programs_forms_none());
  });

  it("says nothing of forms until the reading has answered", () => {
    board({
      programs: {
        ok: false,
        problem: { kind: "unreachable", message: "Nothing answered." },
      },
    });
    expect(panel()).not.toHaveTextContent(m.programs_forms_running());
    expect(panel()).not.toHaveTextContent(m.programs_left_out());
  });

  // A service two forms share is there for both, so one row names both rather
  // than the service being drawn twice.
  it("names every form a service runs for, on its one row", () => {
    board({ programs: read, read: answered });

    expect(screen.getAllByText("Sonarr")).toHaveLength(1);
    expect(row("Sonarr")).toHaveTextContent("Core, Media");
    expect(row("Prowlarr")).toHaveTextContent("Core");
    expect(row("Prowlarr")).not.toHaveTextContent("Media");
  });

  it("says a service no running form holds runs for none", () => {
    board({ programs: read, read: answered });
    expect(row("Plex")).toHaveTextContent(m.programs_no_form());
  });

  // The names are the stack's, from its listing of forms; with no listing, the
  // id is the only name the page has, and a blank would say no form at all.
  it("names a form by its id where the listing has not answered", () => {
    board({
      programs: read,
      controls: { ...controls, forms: undefined },
    });
    expect(row("Sonarr")).toHaveTextContent("core, media");
    expect(within(panel()).getAllByRole("list")[0]).toHaveTextContent("media");
  });

  it("lists what the forms left out, with what each needs and who asked", () => {
    board({ programs: read, read: answered });

    const listed = leftOut();
    expect(listed).toHaveTextContent("SABnzbd");
    expect(listed).toHaveTextContent(m.needs_usenet());
    expect(listed).toHaveTextContent(
      m.programs_asked_by({ forms: "Core, Media" }),
    );
  });

  // Left out on purpose is the operator's setting being honoured. A row among
  // the services would draw it as one that did not start.
  it("keeps what was left out apart from the services that are down", () => {
    board({ programs: read, read: answered });
    const rows = within(panel()).getAllByRole("row");
    expect(rows.some((one) => one.textContent.includes("SABnzbd"))).toBe(false);
  });

  // A lemonfiber can list it among the services as well, as not there. It is
  // still drawn once, as left out, and not as a service that failed.
  it("draws a left-out service listed as not there only as left out", () => {
    board({
      programs: {
        ok: true,
        value: {
          ...stack,
          services: [
            {
              id: "sabnzbd",
              name: "SABnzbd",
              describes: "Downloads over usenet",
              state: "absent",
              criticality: "important",
              profile: "usenet",
              forms: [],
              depends_on: [],
            },
          ],
        },
      },
    });

    expect(screen.getAllByText("SABnzbd")).toHaveLength(1);
    expect(leftOut()).toHaveTextContent("SABnzbd");
    expect(panel()).not.toHaveTextContent(wordFor("stopped"));
    expect(panel()).toHaveTextContent(m.programs_none());
  });

  it("keeps one that was left out and is running anyway", () => {
    board({
      programs: {
        ok: true,
        value: {
          ...stack,
          services: [
            {
              id: "sabnzbd",
              name: "SABnzbd",
              describes: "Downloads over usenet",
              state: "running",
              criticality: "important",
              profile: "usenet",
              forms: [],
              depends_on: [],
            },
          ],
        },
      },
    });

    expect(row("SABnzbd")).toHaveTextContent(wordFor("known"));
    expect(leftOut()).toHaveTextContent("SABnzbd");
  });

  it("says nothing of what was left out where nothing was", () => {
    board({ programs: { ok: true, value: { ...stack, filtered: [] } } });
    expect(panel()).not.toHaveTextContent(m.programs_left_out());
  });

  /** Where the panel lists what is held back, found by its heading. */
  const heldBack = (): HTMLElement =>
    screen.getByText(m.waits_heading()).parentElement ??
    expect.fail("the heading stands on its own");

  it("names each service held back, everything it waits for and how to give a setting, never a value", () => {
    board({ programs: { ok: true, value: { ...stack, waiting: held } } });

    const lines = within(heldBack())
      .getAllByRole("listitem")
      .map((one) => one.textContent);
    expect(lines).toStrictEqual([
      "gluetun waits for the setting gluetun:vpn-type, one of wireguard, openvpn; the secret gluetun:wireguard-key",
      "qbittorrent waits for gluetun, which it runs through",
    ]);
    expect(heldBack()).toHaveTextContent(
      "Give a setting under Service settings, on the Settings screen.",
    );
  });

  it("says what each setting a service waits for is for, as written", () => {
    const description =
      "Which tunnel `VPN_TYPE` names, as www.example.com says.";
    board({
      programs: {
        ok: true,
        value: {
          ...stack,
          waiting: [
            {
              service: "gluetun",
              wants: [
                { kind: "setting", setting: "gluetun:vpn-type", description },
              ],
            },
          ],
        },
      },
    });
    expect(within(heldBack()).getByRole("definition")).toHaveTextContent(
      description,
    );
    expect(within(heldBack()).queryByRole("link")).toBeNull();
  });

  it("says where to give a setting only where a service waits for one", () => {
    const [, through] = held;
    board({
      programs: {
        ok: true,
        value: { ...stack, waiting: through === undefined ? [] : [through] },
      },
    });

    expect(heldBack()).toHaveTextContent(
      "qbittorrent waits for gluetun, which it runs through",
    );
    expect(heldBack()).not.toHaveTextContent(
      "Give a setting under Service settings",
    );
  });

  it("says nothing of what is held back where nothing is", () => {
    board({ programs: { ok: true, value: { ...stack, waiting: [] } } });
    expect(panel()).not.toHaveTextContent(m.waits_heading());
  });

  /** The box the guard's key is typed into. */
  const keyBox = (): HTMLElement | null =>
    screen.queryByLabelText(
      m.secret_enter_label({ secret: "gluetun:wireguard-key" }),
    );

  it("offers entering each secret a service waits for beside it, in a box that hides it", async () => {
    const onask = vi.spyOn(enterer, "onask");
    board({
      programs: { ok: true, value: { ...stack, waiting: held } },
      enterer,
    });

    const box = keyBox() ?? expect.fail("the key is offered for entering");
    expect(box).toHaveAttribute("type", "password");
    expect(box).toHaveAttribute("autocomplete", "off");
    expect(screen.getAllByLabelText(/^Value for /)).toHaveLength(1);

    await userEvent.type(box, "an-example-key");
    await userEvent.click(
      screen.getByRole("button", {
        name: m.action_secret_enter({ secret: "gluetun:wireguard-key" }),
      }),
    );
    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "settings-secret",
      secret: "gluetun:wireguard-key",
      value: "an-example-key",
    });
    expect(box).toHaveValue("");
    onask.mockRestore();
  });

  it("offers no box where nothing can be entered", () => {
    board({ programs: { ok: true, value: { ...stack, waiting: held } } });
    expect(keyBox()).toBeNull();
  });

  it("says what entering a secret came to, after nothing is held back", () => {
    board({
      programs: { ok: true, value: { ...stack, waiting: [] } },
      enterer: { ...enterer, work: [keyEntered] },
    });
    expect(
      within(
        screen.getByRole("status", { name: m.secret_entered() }),
      ).getByText(m.came_secret_entered({ secret: "gluetun:wireguard-key" })),
    ).toBeInTheDocument();
  });

  it("puts a record of a secret entered away", async () => {
    const ondrop = vi.fn();
    board({
      programs: { ok: true, value: { ...stack, waiting: [] } },
      enterer: { ...enterer, work: [keyEntered], ondrop },
    });
    await userEvent.click(
      screen.getByRole("button", { name: m.action_hide_record() }),
    );
    expect(ondrop).toHaveBeenCalledExactlyOnceWith(keyEntered.id);
  });
});

describe("what is coming in", () => {
  const panel = (): HTMLElement =>
    screen.getByRole("region", { name: m.panel_downloading() });

  it("draws how far each one has got", () => {
    board({ moment, flow: "live" });
    expect(
      screen.getByRole("progressbar", { name: m.meter_how_far() }),
    ).toHaveAttribute("aria-valuenow", "62");
    expect(panel()).toHaveTextContent("11.4 MiB/s");
    expect(panel()).toHaveTextContent("8m");
  });

  // A stalled download and one whose client has gone quiet mean opposite
  // things, and the speed is the figure that difference is about.
  it("gives no speed and no time left where neither was measured", () => {
    board({
      moment: changed({
        transfers: {
          panel: "ready",
          data: [
            {
              name: "Some Film (2019)",
              progress: 4,
              protocol: "torrent",
              speed: { reading: "unknown" },
            },
          ],
        },
      }),
      flow: "live",
    });
    expect(panel().querySelectorAll(".figure")).toHaveLength(0);
    expect(panel()).toHaveTextContent(m.value_cannot_say());
  });

  it("says plainly when nothing is downloading", () => {
    board({
      moment: changed({ transfers: { panel: "ready", data: [] } }),
      flow: "live",
    });
    expect(screen.getByText(m.moving_nothing())).toBeInTheDocument();
  });

  it("says why it could not be filled", () => {
    board({ moment: changed({ transfers: unavailable }), flow: "live" });
    expect(panel()).toHaveTextContent(unavailable.data.reason);
  });
});

describe("what is waiting in line", () => {
  const panel = (): HTMLElement =>
    screen.getByRole("region", { name: m.panel_waiting_in_line() });

  it("gives each service a box with what it is holding", () => {
    board({ moment, flow: "live" });
    expect(panel()).toHaveTextContent("sonarr");
    expect(panel()).toHaveTextContent("4");
  });

  it("says plainly when nothing is queued", () => {
    board({
      moment: changed({ queue: { panel: "ready", data: [] } }),
      flow: "live",
    });
    expect(screen.getByText(m.waiting_nothing())).toBeInTheDocument();
  });

  it("says why it could not be filled", () => {
    board({ moment: changed({ queue: unavailable }), flow: "live" });
    expect(panel()).toHaveTextContent(unavailable.data.reason);
  });
});
