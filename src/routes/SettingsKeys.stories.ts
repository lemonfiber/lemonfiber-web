import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Settings from "./Settings.svelte";
import { inForce } from "../api/qualities";
import { browsing } from "../api/keylists";
import {
  claimed,
  keyPreviewed,
  keyer,
  made as justMinted,
  phonePreviewed,
  previewRefused,
  previewUnnamed,
  unpaired,
  unwoken,
  wokenPreviewed,
} from "./keyings";

const answered = { kind: "answered", secondsAgo: 6 } as const;

/**
 * The settings screen with the integration keys, the phones' and this
 * browser's keys, and the phones that can be woken. The rest of the screen
 * stands as it does live.
 */
const meta = {
  title: "Surfaces/Settings/Keys",
  component: Settings,
  args: {
    quality: { ok: true, value: inForce },
    freshness: answered,
  },
} satisfies Meta<typeof Settings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The integration keys: three listed, the mint form, and nothing minted. */
export const IntegrationKeys: Story = {
  args: { keyer },
};

/** A key just minted, its secret shown once with its pin and address. */
export const AKeyJustMinted: Story = {
  args: { keyer: { ...keyer, minted: justMinted } },
};

/** A key just minted as a claim, its link shown once as text and as a code, and no secret. */
export const AKeyJustClaimed: Story = {
  args: { keyer: { ...keyer, claimed } },
};

/** The phones' hardware keys, just after one was revoked. */
export const APhoneKeyRevoked: Story = {
  args: { keyer: { ...keyer, phones: { ok: true, value: unpaired } } },
};

/** The phones' hardware keys, where the signed-in key may not keep them. */
export const PhoneKeysNotForAKey: Story = {
  args: {
    keyer: {
      ...keyer,
      phones: {
        ok: false,
        problem: {
          kind: "declined",
          message:
            "A key may not register, list or revoke device keys, whatever its scope.",
        },
      },
    },
  },
};

/**
 * This browser's key beside the phones', with authenticator metadata kept: the
 * register form, and a browser key offered in place of the password in the
 * mint form.
 */
export const ABrowserKeyRegistered: Story = {
  args: {
    keyer: {
      ...keyer,
      phones: { ok: true, value: browsing },
      browserSaid:
        "yubikey is registered, and can prove it is you when a key is minted.",
    },
  },
};

/** A browser's key refused for want of authenticator metadata, the import offered again. */
export const NoAuthenticatorMetadata: Story = {
  args: {
    keyer: {
      ...keyer,
      phones: { ok: true, value: browsing },
      metadataNamed: true,
      browserSaid: "No authenticator metadata is imported.",
    },
  },
};

/** A console reached by an address, where a browser's key is not offered and a sentence says why. */
export const ReachedByAnAddress: Story = {
  args: { keyer: { ...keyer, keyable: false } },
};

/** The phones that can be woken, just after one was removed. */
export const APhoneNoLongerWoken: Story = {
  args: { keyer: { ...keyer, woken: { ok: true, value: unwoken } } },
};

/** The phones that can be woken, where a removal was not carried out, in lemonfiber's words. */
export const APhoneNotRemoved: Story = {
  args: {
    keyer: {
      ...keyer,
      wokenSaid: "No push endpoint is named iphone",
    },
  },
};

/** The phones that can be woken, where none has asked to be. */
export const NoPhoneWoken: Story = {
  args: {
    keyer: {
      ...keyer,
      woken: { ok: true, value: { endpoints: [], rehearsed: false } },
    },
  },
};

/** The phones that can be woken, while their reading is on its way. */
export const PhonesWokenWaiting: Story = {
  args: { keyer: { ...keyer, woken: undefined } },
};

/** The phones that can be woken, where the signed-in key may not keep them. */
export const PhonesWokenNotForAKey: Story = {
  args: {
    keyer: {
      ...keyer,
      woken: {
        ok: false,
        problem: {
          kind: "declined",
          message:
            "A key may not register, list or remove push endpoints, whatever its scope.",
        },
      },
    },
  },
};

/** Revoking a key, previewed under its question, the yes still offered. */
export const AKeyRevokePreviewed: Story = {
  args: { keyer: { ...keyer, previewed: keyPreviewed } },
};

/** Revoking a phone's key, previewed under its question, the yes still offered. */
export const APhoneKeyRevokePreviewed: Story = {
  args: { keyer: { ...keyer, previewed: phonePreviewed } },
};

/** Revoking a phone's key, previewed and answered without naming it. */
export const APhoneKeyPreviewUnnamed: Story = {
  args: { keyer: { ...keyer, previewed: previewUnnamed } },
};

/** No longer waking a phone, previewed under its question, the yes still offered. */
export const APhoneRemovalPreviewed: Story = {
  args: { keyer: { ...keyer, previewed: wokenPreviewed } },
};

/** No longer waking a phone, its preview refused in lemonfiber's words, the yes still offered. */
export const APhoneRemovalPreviewRefused: Story = {
  args: { keyer: { ...keyer, previewed: previewRefused } },
};
