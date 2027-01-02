/**
 * Architecture rules, in the spirit of the Rust workspace's own.
 *
 * Each one exists because the opposite is easy to do by accident and hard to
 * see in review.
 */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "A cycle means neither module can be understood on its own.",
      from: {},
      to: { circular: true },
    },
    {
      name: "vocabulary-knows-nothing-of-rendering",
      severity: "error",
      comment:
        "src/lib is the vocabulary the interface speaks; components render it. " +
        "A dependency the other way makes the words depend on their presentation.",
      from: { path: "^src/lib" },
      to: { path: "^src/(components|routes)" },
    },
    {
      name: "nothing-reaches-past-the-sdk",
      severity: "error",
      comment:
        "The surface talks to lemonfiber through @lemonfiber/sdk-ts and nothing " +
        "else. A direct fetch would be transport this repo does not own.",
      from: { path: "^src" },
      to: { path: "node_modules/(node-fetch|axios|undici|superagent)" },
    },
    {
      name: "grants-stay-with-the-operator",
      severity: "error",
      comment:
        "A plugin's grants of credentials, and revoking them, are the " +
        "operator's alone. Nothing a household member is shown may reach " +
        "what draws a grant or ends one.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/panels/(Credentials|Granted|Revoking|Plugins|Plugging|PlugOffer)\\.svelte|lib/(credentials|revoking|revoked|plugins|plugging|plugged)\\.ts)$",
      },
    },
    {
      name: "how-each-person-gets-in-stays-with-the-operator",
      severity: "error",
      comment:
        "How each person in the household gets in, and the lock on somebody's " +
        "account, are the operator's alone. Nothing a household member is " +
        "shown may reach what reads or draws either.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/panels/(GetsIn|Tended)\\.svelte|lib/wayin\\.ts)$",
      },
    },
    {
      name: "a-running-copy-stays-with-the-operator",
      severity: "error",
      comment:
        "A backup or restore while it runs, and the word that alerts may be " +
        "missing, are the operator's alone. Nothing a household member is " +
        "shown may reach what reads or draws either.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/(panels/(Copying|Told)\\.svelte|listening\\.svelte\\.ts)|lib/copying\\.ts)$",
      },
    },
    {
      name: "the-machines-health-stays-with-the-operator",
      severity: "error",
      comment:
        "Starting with the machine, what watches the stack from outside, the " +
        "self-healing of stuck downloads, the automations the stack runs and " +
        "where alerts go are the " +
        "operator's alone. Nothing a household member is shown may reach " +
        "what reads or draws them.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/panels/Readout\\.svelte|lib/(boot|watcher|healing|automations|notifying|readout)\\.ts)$",
      },
    },
    {
      name: "finding-subtitles-stays-with-the-operator",
      severity: "error",
      comment:
        "Where finding subtitles stands, each provider and each title missing " +
        "a language, and fetching or proving them, are the operator's alone. " +
        "Nothing a household member is shown may reach what reads or draws them.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/panels/Subtitles\\.svelte|lib/(subtitled|subtitling)\\.ts)$",
      },
    },
    {
      name: "what-a-stop-interrupts-stays-with-the-operator",
      severity: "error",
      comment:
        "What a stop, an update, an uninstall, a configuration change, a " +
        "restart or a switch would interrupt is the operator's alone. Nothing " +
        "a household member is shown may reach what reads or draws it.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/(panels/Unfinished\\.svelte|interrupting\\.svelte\\.ts)|lib/inflight\\.ts)$",
      },
    },
    {
      name: "what-an-act-leaves-stays-with-the-operator",
      severity: "error",
      comment:
        "What an act left behind it, and the command that ends it, are the " +
        "operator's alone. Nothing a household member is shown may reach " +
        "what reads or draws it.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(components/Behind\\.svelte|lib/aftermath\\.ts)$",
      },
    },
    {
      name: "one-way-to-a-stream",
      severity: "error",
      comment:
        "A stream lemonfiber handed a member is played in one place, which hands " +
        "the address on as it came. A second place reading playlists would be " +
        "a second player able to disagree with the first.",
      from: { path: "^src", pathNot: "^src/api/streaming(\\.test)?\\.ts$" },
      to: { path: "node_modules/hls\\.js" },
    },
    {
      name: "the-player-asks-for-nothing",
      severity: "error",
      comment:
        "The player plays what lemonfiber answered and implements no part of " +
        "asking, approving or allowance. Nothing it is built from may " +
        "reach what asks for a title, what can be asked for, or what is left.",
      from: {
        path: "^src/(routes/(Player\\.svelte|(screening|live)\\.svelte\\.ts)|api/streaming\\.ts|lib/(played|live)\\.ts)$",
      },
      to: {
        reachable: true,
        path: "^src/(routes/(AskCard|Asked|Find)\\.svelte|routes/(asks|found|finds|findings)\\.ts|lib/(askable|asker|kinds)\\.ts)$",
      },
    },
    {
      name: "how-this-machine-stands-stays-with-the-operator",
      severity: "error",
      comment:
        "How the console is served, how the stack runs without lemonfiber " +
        "and what setup settled are the operator's alone. Nothing a household " +
        "member is shown may reach what reads or draws them.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(components/Command\\.svelte|lib/machine\\.ts)$",
      },
    },
    {
      name: "what-the-stack-is-set-to-stays-with-the-operator",
      severity: "error",
      comment:
        "Every setting with the decisions it carries, and choosing the " +
        "quality presets or putting the recorded preset back, are the " +
        "operator's alone. Nothing a household member is shown may reach " +
        "what reads or draws them.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/panels/(Configuration|Quality)\\.svelte|lib/(configured|tuning)\\.ts)$",
      },
    },
    {
      name: "what-the-operator-keeps-stays-with-the-operator",
      severity: "error",
      comment:
        "Proving a plugin again and running its recipes, the plugin " +
        "catalogue, minting a key as a claim, the phones' hardware keys and " +
        "the phones that can be woken, updating or backing up one service, " +
        "running a scheduled task and how its last run went, and the " +
        "console's read of what the signed-in key can use are " +
        "the operator's alone. Nothing a household member is shown may " +
        "reach what reads or draws them.",
      from: { path: "^src/routes/Member\\.svelte$" },
      to: {
        reachable: true,
        path: "^src/(routes/(panels/(PlugRecipes|PlugInputs|PlugCatalogue|Keys|Phones|Woken|Updates|Backups|Scheduled)\\.svelte|(keying|abling)\\.svelte\\.ts|errands\\.ts)|lib/(proving|catalogued|keys|phones|woken|updating|upkeep|scheduling|scheduled|ran)\\.ts|api/(keying|abilities)\\.ts)$",
      },
    },
    {
      name: "no-orphans",
      severity: "error",
      comment: "A module nothing imports is either dead or wired up wrong.",
      from: {
        orphan: true,
        pathNot: [
          "\\.d\\.ts$",
          "\\.(test|stories)\\.ts$",
          "^src/main\\.ts$",
          "^src/app\\.css$",
        ],
      },
      to: {},
    },
    {
      name: "no-dev-dep-in-what-ships",
      severity: "error",
      comment: "Something that ships must not lean on a tool that does not.",
      from: { path: "^src", pathNot: "\\.(test|testing|stories)\\.ts$" },
      // Svelte is a compiler: it is a dev dependency whose small runtime is
      // bundled into the output, so a component importing it is correct.
      to: { dependencyTypes: ["npm-dev"], pathNot: "^node_modules/svelte/" },
    },
    {
      name: "test-helpers-stay-with-the-tests",
      severity: "error",
      comment:
        "A .testing.ts module holds helpers the suites share. It may lean on " +
        "test tools and is outside the coverage gate, which holds only while " +
        "nothing that ships can reach it.",
      from: { pathNot: "\\.(test|testing|stories)\\.ts$" },
      to: { path: "\\.testing\\.ts$" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "^(coverage|dist|storybook-static|src/paraglide)" },
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "browser", "svelte"],
      extensions: [".ts", ".js", ".svelte"],
    },
  },
};
