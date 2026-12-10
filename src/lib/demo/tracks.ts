// ─── Demo talk tracks: one story per persona ─────────────────────────────────
//
// What /demo shows and what the presenter guide (components/demo/DemoGuide.tsx)
// walks through in demo mode. Each track opens with "Imagine you wake up
// tomorrow and ...", then follows the route a presenter takes that persona
// through the app: what is on screen, what to say, what to click next.
//
// The figures in `proof` are what the seeded data shows (checked on the pages);
// agent answers are live, so a run may word a finding differently. Keep a step's
// route a real page: the guide matches the current path against it.

export type DemoPersona =
  | "hop"
  ;

export type DemoStep = {
  title: string;
  /** Where the step happens. May carry a query (?q= auto-asks an agent). */
  route: string;
  /** What is on screen to point at. */
  show: string;
  /** The line to say. */
  say: string;
  /** What to click to move the story on. */
  click?: string;
  /** Figures worth quoting on this step. */
  proof?: string[];
};

export type DemoTrack = {
  id: DemoPersona;
  role: string;
  minutes: number;
  /** "Imagine you wake up tomorrow and ..." */
  hook: string;
  /** Why it matters before lunch. */
  stakes: string;
  today: string[];
  withIt: string[];
  steps: DemoStep[];
  close: string;
  /** The Snowflake capabilities the track shows. */
  snowflake: string[];
  /** Set-up and clean-up so the story lands the same way every time. */
  prep: string[];
};

const q = (s: string) => encodeURIComponent(s);

export const DEMO_TRACKS: DemoTrack[] = [
  {
    id: "hop",
    role: "Head of Planning",
    minutes: 9,
    hook:
      "Imagine you wake up tomorrow and the plan the board signed in May (AUD 90.32M at +4.3% like-for-like) is already AUD 2.18M short on the latest estimate, the business is trading 2.4% behind last year, and someone has edited a store's December like-for-like through a spreadsheet import.",
    stakes:
      "You own the number. If the store plan and the product plan don't add up, or the locked plan is changing without sign-off, it's your credibility at the next board.",
    today: [
      "A store plan workbook, an MFP workbook and a WSSI, reconciled by hand",
      "No record of who changed a locked number, or why",
      "\"Which states are weak?\" answered with a pivot table, not a cause",
    ],
    withIt: [
      "Store plan, MFP and WSSI on one governed model that ties to the cent",
      "Every edit after lock owned, reasoned and flagged",
      "An investigator and a sandbox builder that turn a weak plan into costed options",
    ],
    steps: [
      {
        title: "The locked plan",
        route: "/hop",
        show: "Overview: the H1 store plan against the baseline approved on 27 May, like-for-like, new stores, trading to date, the latest estimate, and an AI read of the screen with every number checked.",
        say: "This is the plan of record, locked at the board and versioned. Trading is behind, the latest estimate is short of budget, and the AI read tells you where the risk sits: Buying's committed range doesn't deliver the growth.",
        proof: ["Latest estimate AUD 88.14M vs the AUD 90.32M budget (-2.4%)", "Trading to date -2.4% vs last year", "Live plan +AUD 274K since approval"],
      },
      {
        title: "Where the plan is weak",
        route: "/hop/store-plan",
        show: "The store plan by state, region and format, with each store's like-for-like and any recorded reason.",
        say: "Sixty stores, each with its own like-for-like. The question every Head of Planning gets is \"which states are soft, and is that real?\"",
        click: "Open the Planning Investigator from the page link.",
      },
      {
        title: "Mix, not performance",
        route: `/hop/investigate?q=${q("Why does QLD plan weaker like-for-like than the rest of the business?")}`,
        show: "The Planning Investigator separates store mix from rate: QLD is weakest mostly because of which stores it has.",
        say: "QLD isn't underperforming store for store. It has more of the regional standard stores that plan lower everywhere. And VIC isn't weak at all: two stores with a recorded refurbishment and a cannibalisation are dragging its average.",
        click: "Click Build it in a sandbox on the action.",
        proof: ["QLD plans about 3.85% like-for-like, and most of the gap is store mix"],
      },
      {
        title: "Try it safely",
        route: `/hop/sandbox?q=${q("What if the QLD Metro Standard stores planned at their peer rate?")}`,
        show: "The Sandbox builder's options, with guardrails: above the best store, overriding a recorded reason, or moving the plan off the approved total.",
        say: "Each option is costed against the approved plan. It warns before you plan a store above the best performer, or overwrite a reason someone recorded. Open one and it becomes a real sandbox; the live plan doesn't change.",
        click: "Open as sandbox. It opens the store plan with the sandbox loaded.",
      },
      {
        title: "Governance",
        route: "/hop/approve",
        show: "Approve & lock: the approved baseline, the live plan, every edit since approval with its owner and reason, and the one failing the rules.",
        say: "Eight edits since the plan was locked, each with an owner and a reason. One failed the rules: S009's December like-for-like went from 7.9% to 8.9% through a spreadsheet import, with no escalation, and the system caught it. That's the control the board actually cares about.",
        proof: ["8 edits since approval, 1 failing the rules", "S009 Dec LFL 7.90% to 8.90%, spreadsheet-import, post-lock without escalation"],
      },
    ],
    close:
      "You can tell the board where the plan is soft and why, show a costed fix in a sandbox, and prove every change to the locked plan has an owner, in one place instead of three workbooks.",
    snowflake: [
      "Governed planning model in Snowflake (views tie store plan, MFP and WSSI)",
      "Transactional writes with an audit trail",
      "Cortex Agents (Planning Investigator, Sandbox builder)",
      "AI insights with guardrails on every figure",
    ],
    prep: [
      "Sandbox builder: proposals are kept, and opened sandboxes create PLAN_SCENARIO rows. Delete your test sandboxes afterwards.",
      "Leave other users' sandboxes alone.",
    ],
  },
];

export const trackById = (id: string | null | undefined): DemoTrack | undefined =>
  DEMO_TRACKS.find((t) => t.id === id);

/** The path a step's route points at, decoded, without its query. */
export function stepPath(route: string): string {
  const p = route.split("?")[0].split("#")[0];
  try { return decodeURIComponent(p); } catch { return p; }
}

/** The step of `track` a page is on. Two steps can share a page (/agent asks
 *  the decline, then the spike), so a page's ?q= picks the step that asks that
 *  question; otherwise the current step if it is on this page; otherwise the
 *  first step on it. -1 when the page is not in the track. The brand page's
 *  Investigate links carry ?q=, so a presenter who clicks them lands on the
 *  right step without touching Next. */
export function stepForPath(track: DemoTrack, pathname: string, current = -1, search = ""): number {
  let path = pathname;
  try { path = decodeURIComponent(pathname); } catch { /* keep raw */ }
  path = path.replace(/\/+$/, "") || "/";
  const onPage = track.steps.map((_, i) => i).filter((i) => stepPath(track.steps[i].route) === path);
  if (!onPage.length) return -1;
  const q = new URLSearchParams(search).get("q");
  if (q !== null) {
    const asked = onPage.find((i) => new URLSearchParams(track.steps[i].route.split("?")[1] ?? "").get("q") === q);
    if (asked !== undefined) return asked;
  }
  return current >= 0 && onPage.includes(current) ? current : onPage[0];
}

/** A step's route with the persona tag, so a shared page (/agent) keeps the
 *  track's sidebar across the full-page reload. */
export function stepHref(track: DemoTrack, step: DemoStep): string {
  if (!/^\/(agent|assessment|settings|demo)(\/|\?|$)/.test(step.route)) return step.route;
  return step.route + (step.route.includes("?") ? "&" : "?") + `persona=${track.id}`;
}
