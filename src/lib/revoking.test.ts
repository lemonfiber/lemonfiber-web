import { describe, expect, it } from "vitest";
import {
  changedByRevoking,
  drawnOffer,
  everyRevoking,
  givenForRevoke,
  isRevoking,
  revoking,
  standingRevoke,
} from "./revoking";
import { replaceLines, revokeLines } from "./revoked";
import type { Work } from "./work";
import {
  certified,
  endingKomga,
  inventory,
  komgaGrant,
  replacedCertificate,
  replaceOffer,
  replacingCertificate,
  revokedGrant,
  revokeOffer,
  wouldReplace,
  wouldRevoke,
} from "../api/credentials";
import * as m from "../paraglide/messages.js";

/** The Komga grant, as the panel asks about it. */
const asked = {
  doing: "credentials-revoke",
  plugin: komgaGrant.plugin,
  credential: komgaGrant.credential,
} as const;

/** A record of what ending the Komga grant would come to. */
const revokeRead: Work = {
  id: "71",
  doing: "credentials-revoke",
  scoped: false,
  given: { plugin: komgaGrant.plugin, credential: komgaGrant.credential },
  at: "done",
  job: undefined,
  came: { kind: "credentials", report: wouldRevoke },
};

/** A record of that grant ended under its reading. */
const revokeMade: Work = {
  ...revokeRead,
  id: "72",
  came: { kind: "credentials", report: revokedGrant },
};

/** A record of what replacing the internal certificate would come to. */
const replaceRead: Work = {
  id: "81",
  doing: "internal-certificate-replace",
  scoped: false,
  given: {},
  at: "done",
  job: undefined,
  came: { kind: "credentials", report: wouldReplace },
};

/** A record of the internal certificate replaced under its reading. */
const replaceMade: Work = {
  ...replaceRead,
  id: "82",
  given: { offer: replaceOffer },
  came: { kind: "credentials", report: replacedCertificate },
};

describe("what the credentials panel asks for", () => {
  it("is every request it makes, and nothing else", () => {
    expect(everyRevoking.every(isRevoking)).toBe(true);
    expect(isRevoking("plugin-remove")).toBe(false);
    expect(revoking.owns("credentials-revoke")).toBe(true);
    expect(revoking.owns("internal-certificate-replace")).toBe(true);
  });

  it("asks nothing before a reading, which is itself the question", () => {
    expect(revoking.question(asked)).toBeUndefined();
    expect(revoking.same(undefined, asked)).toBe(false);
  });
});

describe("what each asking sends", () => {
  it("reads the grant by the plugin and the credential", () => {
    expect(givenForRevoke(asked)).toStrictEqual({
      plugin: "comic-shelf",
      credential: "komga.api_key",
    });
  });

  it("ends it carrying the name its reading gave itself", () => {
    expect(revoking.given({ ...asked, offer: revokeOffer })).toStrictEqual({
      plugin: "comic-shelf",
      credential: "komga.api_key",
      offer: revokeOffer,
    });
  });
});

describe("what asking to replace the internal certificate sends", () => {
  it("reads the replacement naming nothing, there being one certificate", () => {
    expect(
      givenForRevoke({ doing: "internal-certificate-replace" }),
    ).toStrictEqual({});
  });

  it("replaces it carrying the name its reading gave itself", () => {
    expect(
      revoking.given({
        doing: "internal-certificate-replace",
        offer: replaceOffer,
      }),
    ).toStrictEqual({ offer: replaceOffer });
  });
});

describe("what replacing the internal certificate changes", () => {
  it("changes the settings once it is replaced, and not on its reading", () => {
    expect(
      changedByRevoking({ kind: "credentials", report: replacedCertificate }),
    ).toBe(true);
    expect(
      changedByRevoking({ kind: "credentials", report: wouldReplace }),
    ).toBe(false);
    expect(
      changedByRevoking({
        kind: "credentials",
        report: { ...wouldReplace, rehearsed: true },
      }),
    ).toBe(false);
  });
});

describe("the replacement's reading standing for a yes", () => {
  it("is the newest replacement's reading, with the name it gave itself", () => {
    expect(standingRevoke([replaceRead])).toStrictEqual({
      doing: "internal-certificate-replace",
      id: replaceRead.id,
      offer: replaceOffer,
      rotation: replacingCertificate,
    });
  });

  it("stands whether or not the answer calls itself a rehearsal", () => {
    const rehearsed: Work = {
      ...replaceRead,
      came: {
        kind: "credentials",
        report: { ...wouldReplace, rehearsed: true },
      },
    };
    expect(standingRevoke([rehearsed])?.offer).toBe(replaceOffer);
  });

  it("is gone once it is replaced, or where the reading names no offer", () => {
    expect(standingRevoke([replaceMade, replaceRead])).toBeUndefined();
    const unnamed: Work = {
      ...replaceRead,
      came: {
        kind: "credentials",
        report: {
          ...wouldReplace,
          rotated: { ...replacingCertificate, offer: null },
        },
      },
    };
    expect(standingRevoke([unnamed])).toBeUndefined();
    const plain: Work = {
      ...replaceRead,
      came: { kind: "credentials", report: certified },
    };
    expect(standingRevoke([plain])).toBeUndefined();
  });

  it("is not taken for a grant's reading, nor a grant's for it", () => {
    const crossed: Work = {
      ...revokeRead,
      came: { kind: "credentials", report: wouldReplace },
    };
    expect(standingRevoke([crossed])).toBeUndefined();
    const swapped: Work = {
      ...replaceRead,
      came: { kind: "credentials", report: wouldRevoke },
    };
    expect(standingRevoke([swapped])).toBeUndefined();
  });
});

describe("how a standing reading is drawn", () => {
  it("draws a grant's reading with its own words, and a yes ending it", () => {
    expect(
      drawnOffer({
        doing: "credentials-revoke",
        id: "71",
        offer: revokeOffer,
        plugin: "comic-shelf",
        credential: "komga.api_key",
        revoked: endingKomga,
      }),
    ).toStrictEqual({
      title: m.credential_revoke_title(),
      prose: m.credential_revoke_prose({ offer: revokeOffer }),
      lines: revokeLines(endingKomga),
      yes: m.action_grant_revoke_yes({ offer: revokeOffer }),
      agreed: {
        doing: "credentials-revoke",
        plugin: "comic-shelf",
        credential: "komga.api_key",
        offer: revokeOffer,
      },
    });
  });

  it("draws the replacement's reading with its own words, and a yes replacing it", () => {
    expect(
      drawnOffer({
        doing: "internal-certificate-replace",
        id: "81",
        offer: replaceOffer,
        rotation: replacingCertificate,
      }),
    ).toStrictEqual({
      title: m.credential_replace_title(),
      prose: m.credential_replace_prose({ offer: replaceOffer }),
      lines: replaceLines(replacingCertificate),
      yes: m.action_certificate_replace_yes({ offer: replaceOffer }),
      agreed: { doing: "internal-certificate-replace", offer: replaceOffer },
    });
  });
});

describe("what a revoke changes", () => {
  it("changes the settings once a grant is ended, and not on a reading", () => {
    expect(
      changedByRevoking({ kind: "credentials", report: revokedGrant }),
    ).toBe(true);
    expect(
      changedByRevoking({ kind: "credentials", report: wouldRevoke }),
    ).toBe(false);
    expect(changedByRevoking({ kind: "unread" })).toBe(false);
  });
});

describe("the reading standing for a yes", () => {
  it("is the newest revoke's reading, with the grant it names", () => {
    expect(standingRevoke([revokeRead])).toStrictEqual({
      doing: "credentials-revoke",
      id: revokeRead.id,
      offer: revokeOffer,
      plugin: "comic-shelf",
      credential: "komga.api_key",
      revoked: wouldRevoke.revoked,
    });
  });

  it("is gone once the grant is ended, or while the newest is under way", () => {
    expect(standingRevoke([revokeMade, revokeRead])).toBeUndefined();
    const underWay: Work = {
      ...revokeRead,
      at: "under-way",
      job: "j1",
    };
    expect(standingRevoke([underWay])).toBeUndefined();
    expect(standingRevoke([])).toBeUndefined();
  });

  it("is nothing where the answer holds no reading, or names no grant", () => {
    const unread: Work = { ...revokeRead, came: { kind: "unread" } };
    expect(standingRevoke([unread])).toBeUndefined();
    const plain: Work = {
      ...revokeRead,
      came: { kind: "credentials", report: { ...inventory, rehearsed: true } },
    };
    expect(standingRevoke([plain])).toBeUndefined();
    const unnamed: Work = { ...revokeRead, given: { plugin: "comic-shelf" } };
    expect(standingRevoke([unnamed])).toBeUndefined();
    const nobody: Work = {
      ...revokeRead,
      given: { credential: "komga.api_key" },
    };
    expect(standingRevoke([nobody])).toBeUndefined();
  });
});
