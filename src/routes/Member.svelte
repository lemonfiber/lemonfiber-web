<script lang="ts">
  import { onMount } from "svelte";
  import Asked from "./Asked.svelte";
  import Away from "./Away.svelte";
  import Find from "./Find.svelte";
  import LiveTV from "./LiveTV.svelte";
  import Player from "./Player.svelte";
  import Shelf from "./Shelf.svelte";
  import Shell from "./Shell.svelte";
  import WhereToWatch from "./WhereToWatch.svelte";
  import { Hearing } from "./hearing.svelte";
  import { Live } from "./live.svelte";
  import { Screening } from "./screening.svelte";
  import type { Reaching } from "../api/asking";
  import {
    askableOf,
    flagged,
    freshOnce,
    heard,
    knocked,
    REQUESTS,
    shelfOf,
    SUBTITLE_LANGUAGES,
    takingArtwork,
    takingFoundPoster,
    titleOf,
    watchingOf,
    wished,
    type Answer,
    type Heard,
  } from "../api/member";
  import {
    foundBy,
    type Asked as Wished,
    type Found,
    type FoundTitle,
  } from "../lib/askable";
  import { flagSaid } from "../lib/flagging";
  import { answeredAt } from "../lib/freshness";
  import { accessOf, stampOf, UNSTAMPED } from "./held";
  import { A_SECOND } from "../lib/instant";
  import {
    memberMenu,
    pathOfRoom,
    readOf,
    whereabouts,
    type Room,
    type Whereabouts,
  } from "../lib/rooms";
  import { ours } from "../lib/places";
  import type { Household } from "../lib/wire";
  import type { PartWays } from "../lib/partway";
  import type { Told } from "../lib/title";
  import type { Holding, Shelf as Held } from "../lib/yours";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** What reaching this run takes. */
    reaching: Reaching;
    /** The household member the door said this session is for. */
    member: string;
    /** What being turned away asks for, with what lemonfiber said. */
    onrefused: (said: string) => void;
  }

  let { reaching, member, onrefused }: Props = $props();

  /** How often every stamp on the screen is worked out again. */
  const A_TICK = 1000;

  let where = $state<Whereabouts>(whereabouts(globalThis.location.pathname));
  let own = $state<Heard<Household> | undefined>(undefined);
  let kept = $state<Household | undefined>(undefined);
  let keptAt = $state<number | undefined>(undefined);
  let shelf = $state<Heard<Held> | undefined>(undefined);
  let shelfAt = $state<number | undefined>(undefined);
  let watching = $state<Heard<PartWays> | undefined>(undefined);
  let away = $state<Answer<string> | undefined>(undefined);
  let opened = $state<Holding | undefined>(undefined);
  let told = $state<Heard<Told> | undefined>(undefined);
  let languages = $state<readonly string[]>([]);
  let term = $state("");
  let searchedFor = "";
  let lastPage = "";
  let pages = $state<readonly Found[]>([]);
  let foundAt = $state(0);
  let reading = $state<"first" | "more" | undefined>(undefined);
  let unread = $state<Exclude<Heard<Found>, { at: "answered" }> | undefined>(
    undefined,
  );
  let chosen = $state<FoundTitle | undefined>(undefined);
  let rehearsal = $state<Heard<Wished> | undefined>(undefined);
  let sent = $state<Heard<Wished> | undefined>(undefined);
  let sending = $state(false);
  let now = $state(Date.now());

  const hearing = new Hearing(() => ({ reaching, member }), turned);
  const screening = new Screening(() => ({ reaching, member }), turned);
  const live = new Live(() => ({ reaching, member }), turned);

  /** How many searches this screen has made, which is what tells the latest. */
  let searching = 0;

  /** How many titles have been chosen to ask for, which tells the latest. */
  let choosing = 0;

  /** What tells the chosen title's ask from every other, the same each time it is sent again. */
  let once = freshOnce();

  /** How many askings this screen has made, which is what tells the latest. */
  let asking = 0;

  /** How many titles have been opened, which is what tells the latest. */
  let opening = 0;

  /**
   * Whether the latest asking about them went unanswered, or was refused with the
   * session still standing — both are drawn in place, with a way to ask again.
   */
  const quiet = $derived(own?.at === "unanswered" || own?.at === "declined");

  /** What lemonfiber said when it declined the latest asking, where it did. */
  const declined = $derived(own?.at === "declined" ? own.said : undefined);

  /**
   * When what they asked for was last answered: answered, or quiet since then
   * where the latest asking went unanswered.
   */
  const asked = $derived(stampOf(keptAt, quiet, now));
  const watched = $derived(own?.at === "answered" ? asked : UNSTAMPED);
  const stocked = $derived(
    shelfAt === undefined ? UNSTAMPED : answeredAt(shelfAt, now),
  );
  const searched = $derived(answeredAt(foundAt, now));

  /** What they may watch, as this arrival's asking answered it and no other. */
  const access = $derived(accessOf(own));

  /**
   * Go to one of their rooms, where the browser was not asked for something
   * this page cannot give.
   */
  function go(to: Room, event: MouseEvent): void {
    if (!ours(event)) return;
    event.preventDefault();
    globalThis.history.pushState(undefined, "", pathOfRoom(to));
    arrive({ room: to });
  }

  /**
   * Arrive somewhere and ask what it is drawn from.
   *
   * What the last place was answered with is dropped on the way in, bar what
   * they asked for. A shelf or a limit read for another arrival is a copy of
   * what somebody may watch that nobody has confirmed since.
   */
  function arrive(to: Whereabouts): void {
    where = to;
    own = undefined;
    shelf = undefined;
    shelfAt = undefined;
    watching = undefined;
    away = undefined;
    close();
    screening.close();
    live.close();
    forget();
    void ask(to);
    hearing.arrive(to);
  }

  /**
   * Drop what any search found, and the title chosen from it. What a search
   * found is what the member's limits let through when it was asked, and is
   * not kept past the room it was asked in.
   */
  function forget(): void {
    searching += 1;
    choosing += 1;
    pages = [];
    reading = undefined;
    unread = undefined;
    chosen = undefined;
    rehearsal = undefined;
    sent = undefined;
    sending = false;
  }

  /**
   * Search for some words, from the first page.
   *
   * What an earlier search found is dropped on the way in, so a page never
   * shows titles another search found.
   */
  function search(words: string): void {
    searchedFor = words;
    pages = [];
    void page(askableOf(member, words, undefined, hearing.asking), "first");
  }

  /** Read the page that begins where the last one said the next begins. */
  function more(after: string): void {
    void page(askableOf(member, searchedFor, after, hearing.asking), "more");
  }

  /** Read again the page that went unread. */
  function again(): void {
    void page(lastPage, pages.length === 0 ? "first" : "more");
  }

  /**
   * Read one page of the search, and take what it came to where no later
   * reading has overtaken it. Turned away, the session no longer stands.
   */
  async function page(path: string, which: "first" | "more"): Promise<void> {
    searching += 1;
    const latest = searching;
    lastPage = path;
    unread = undefined;
    reading = which;
    const came = await heard(reaching, path, "askable");
    if (came.at === "refused") {
      turned(came.said);
      return;
    }
    if (latest !== searching) return;
    reading = undefined;
    if (came.at !== "answered") {
      unread = came;
      return;
    }
    if (pages.length === 0) foundAt = Date.now();
    pages = [...pages, came.value];
  }

  /**
   * Open one title the search found, and rehearse asking for it.
   *
   * Each title opened gets an ask of its own, so an ask sent again after no
   * answer is never mistaken for asking for something else.
   */
  async function choose(title: FoundTitle): Promise<void> {
    choosing += 1;
    const latest = choosing;
    chosen = title;
    rehearsal = undefined;
    sent = undefined;
    sending = false;
    once = freshOnce();
    const answer = await wished(reaching, title, true);
    if (answer.at === "refused") {
      turned(answer.said);
      return;
    }
    if (latest === choosing) rehearsal = answer;
  }

  /**
   * Ask for the chosen title.
   *
   * Sent again after no answer, it carries the same `once`, so lemonfiber asks
   * for it once however many times it arrived. Nothing is queued: an ask that
   * went unanswered is said so, and waits for them to press again.
   */
  async function wish(title: FoundTitle): Promise<void> {
    const latest = choosing;
    sending = true;
    const answer = await wished(reaching, title, false, once);
    if (answer.at === "refused") {
      turned(answer.said);
      return;
    }
    if (latest !== choosing) return;
    sending = false;
    sent = answer;
  }

  /**
   * Put the chosen title away. Where it was asked for, the search is read
   * again, so where each title stands is lemonfiber's answer since.
   */
  function putAway(): void {
    const asked = sent?.at === "answered";
    choosing += 1;
    chosen = undefined;
    rehearsal = undefined;
    sent = undefined;
    sending = false;
    if (asked) search(searchedFor);
  }

  /**
   * Open one title over the shelf, and read what it is.
   *
   * It is read each time it is opened, so what it says is what lemonfiber
   * answered then. An answer for a title since closed, or opened again, dates
   * nothing and is dropped. Turned away, the session no longer stands.
   */
  async function open(holding: Holding): Promise<void> {
    opening += 1;
    const latest = opening;
    opened = holding;
    told = undefined;
    languages = [];
    const where = titleOf(member, holding.id);
    const offered = heard(reaching, SUBTITLE_LANGUAGES, "subtitle-languages");
    const answer = await heard(reaching, where, "title");
    if (answer.at === "refused") {
      turned(answer.said);
      return;
    }
    if (latest === opening) told = answer;
    const spoken = await offered;
    if (latest === opening && spoken.at === "answered")
      languages = spoken.value.languages;
  }

  /**
   * Flag the subtitle placed for the opened title, or one of its episodes, in
   * one of the household's languages, and say what came of it. Turned away,
   * the session no longer stands.
   */
  async function flag(id: string, language: string): Promise<string> {
    const came = await flagged(reaching, id, language);
    if (came.at === "refused") turned(came.said);
    return flagSaid(came);
  }

  /** Put the opened title away. */
  function close(): void {
    opening += 1;
    opened = undefined;
    told = undefined;
    languages = [];
  }

  /**
   * Ask what they asked for, and whatever else the place they are at is drawn
   * from, together.
   *
   * What they asked for is asked everywhere, because it is the one read that is
   * theirs wherever they stand. Refused, it is lemonfiber saying this session no
   * longer stands, and the page is put away whatever else was asked. Answered,
   * it is what settles that a refusal of the other read was about that read.
   */
  async function ask(to: Whereabouts): Promise<void> {
    asking += 1;
    const latest = asking;
    const theirs = heard(reaching, REQUESTS, "household");

    if ("away" in to) {
      const [mine, there] = await Promise.all([
        theirs,
        knocked(reaching, readOf(to.away)),
      ]);
      if (settled(latest, mine)) away = there;
      return;
    }

    if (to.room === "asked" || to.room === "find") {
      settled(latest, await theirs);
      return;
    }

    const [mine, held, partWay] = await Promise.all([
      theirs,
      heard(reaching, shelfOf(member), "held"),
      heard(reaching, watchingOf(member), "part-way"),
    ]);
    if (!settled(latest, mine)) return;
    if (held.at === "refused") {
      turned(held.said);
      return;
    }
    if (partWay.at === "refused") {
      turned(partWay.said);
      return;
    }
    shelf = held;
    shelfAt = held.at === "answered" ? Date.now() : undefined;
    watching = partWay;
  }

  /**
   * Take what asking about them came to, and say whether anything else asked
   * alongside it is still worth drawing.
   *
   * An answer to an asking a later one has overtaken dates nothing, since it
   * would put a place the reader left on the one they are at. Being turned away
   * is not the place's own, and is passed on wherever the reader has gone.
   */
  function settled(latest: number, mine: Answer<Household>): boolean {
    if (mine.at === "refused") {
      turned(mine.said);
      return false;
    }
    if (latest !== asking) return false;

    own = mine;
    if (mine.at === "answered") {
      kept = mine.value;
      keptAt = Date.now();
      hearing.saw(mine.value);
    }
    return true;
  }

  /** Put the page away, carrying what lemonfiber said to the door. */
  function turned(said: string | undefined): void {
    onrefused(said ?? m.unlock_signed_out_prose());
  }

  onMount(() => {
    const back = (): void => {
      arrive(whereabouts(globalThis.location.pathname));
    };

    globalThis.addEventListener("popstate", back);
    void ask(where);
    hearing.arrive(where);
    const clock = globalThis.setInterval(() => {
      now = Date.now();
    }, A_TICK);

    return () => {
      globalThis.clearInterval(clock);
      globalThis.removeEventListener("popstate", back);
      screening.close();
      live.close();
    };
  });
</script>

<!--
  What a household member is shown: what they asked for, what the household
  holds that they can watch, and the live TV channels they may watch.

  Which of the two surfaces is drawn is decided by who signed in, and this is
  the one a member gets whatever address they opened. At an address that is one
  of the console's it asks lemonfiber the read that address is drawn from, and
  shows what lemonfiber said rather than an empty page.

  Nothing here holds a permission. What is drawn is what lemonfiber answered
  about the member this session is for, and a control this page does not draw is
  one lemonfiber refuses whoever reaches it.
-->
<Shell
  place={"room" in where ? where.room : undefined}
  menu={memberMenu}
  ongo={go}
>
  {#snippet brand()}
    {m.member_house()}
  {/snippet}
  {#if "away" in where}
    <Away answer={away} />
  {:else if where.room === "find"}
    <Find
      {term}
      {pages}
      {reading}
      {unread}
      freshness={searched}
      oninput={(typed: string) => {
        term = typed;
      }}
      onsearch={() => {
        search(term.trim());
      }}
      onmore={more}
      onagain={again}
      posters={(key: string) =>
        takingFoundPoster(reaching, member, foundBy(key))}
      opened={chosen}
      {rehearsal}
      {sent}
      {sending}
      onopen={(title: FoundTitle) => {
        void choose(title);
      }}
      onask={(title: FoundTitle) => {
        void wish(title);
      }}
      onrehearse={(title: FoundTitle) => {
        void choose(title);
      }}
      onclose={putAway}
      choices={hearing.choices}
      picked={hearing.asking?.key}
      onkind={(key: string) => {
        hearing.pick(key);
        if (searchedFor !== "") search(searchedFor);
      }}
    />
  {:else if where.room === "held"}
    <Shelf
      {access}
      {watched}
      {shelf}
      {watching}
      freshness={stocked}
      posters={(id: string) => takingArtwork(reaching, member, id, "poster")}
      {opened}
      {told}
      onopen={(holding: Holding) => {
        void open(holding);
      }}
      onclose={close}
      onplay={(id: string, name: string) => {
        void screening.play(id, name);
      }}
      {languages}
      onflag={flag}
      onretry={() => {
        void ask(where);
      }}
    >
      {#snippet ways()}
        <LiveTV
          listed={hearing.listed}
          guide={hearing.guide}
          screen={live.screen}
          now={Math.floor(now / A_SECOND)}
          onwatch={live.watch}
          onguide={hearing.openGuide}
          onunguide={hearing.closeGuide}
          onstop={live.stopped}
          onretry={live.retry}
          onclose={live.close}
        />
        <WhereToWatch door={hearing.door} />
      {/snippet}
    </Shelf>
    {#if screening.screen !== undefined}
      {@const playing = screening.screen}
      <Player
        screen={playing}
        onstop={(said: string) => {
          screening.stopped(said);
        }}
        onretry={() => {
          void screening.retry();
        }}
        onclose={() => {
          screening.close();
        }}
      />
    {/if}
  {:else}
    <Asked
      household={kept}
      freshness={asked}
      {quiet}
      said={declined}
      onretry={() => {
        void ask(where);
      }}
      fresh={hearing.fresh}
      telling={hearing.telling}
      choosing={hearing.choosing}
      ontick={(id: string) => {
        void hearing.tick(id);
      }}
    />
  {/if}
</Shell>
