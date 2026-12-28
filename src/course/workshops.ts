import type { Frame } from './encounter-frame.js';

// A workshop earns a seal (6). Keep the selected tools in the transcript so
// the grading endpoint can recompute the outcome without trusting a client flag.
export type Workshop = {
  title: string;
  instrument: NonNullable<Frame['instrument']>;
  trials?: Frame['trials'];
  furnaces?: Frame['furnaces'];
  gauges?: (draft: number[]) => Frame['gauges'];
  goal: string;
  hint: string;
  tools: string[];
  slots: number;
  ordered?: boolean;
  readings: (draft: number[]) => string[];
  wins: (draft: number[]) => boolean;
  commit: string;
};

const sum = (values: number[]) => values.reduce((n, v) => n + v, 0);

// The reader follows references in order. Dead ends and loops stay visible.
export function trail(
  title: string,
  start: string,
  end: string,
  links: string[],
  slots = 3,
): Workshop {
  const route = (d: number[]) => {
    let at = start;
    for (const i of d) {
      const [from, to] = links[i].split(' → ');
      if (from !== at) return 'Broken at ' + from + ' · Expected ' + at;
      at = to;
    }
    return at;
  };
  return {
    instrument: 'trail',
    title,
    goal:
      'Follow ' +
      slots +
      ' links from ' +
      start +
      ' to ' +
      end +
      '. Each link must start where the last one ended.',
    hint: 'Read the arrows like directions. If one link ends at Charter, the next has to start at Charter. Tap a misplaced link to remove it.',
    tools: links,
    slots,
    ordered: true,
    readings: (d) => ['Reader · ' + route(d), ...d.map((v, i) => i + 1 + '. ' + links[v])],
    wins: (d) => route(d) === end,
    commit: 'Send the reader',
  };
}

// The spire shares a fuel budget across different combinations of furnaces.
export function spire(
  title: string,
  demand: number,
  budget: number,
  capacity: number[],
  fuel: number[],
): Workshop {
  const rate = (d: number[]) => sum(d.map((i) => capacity[i]));
  const cost = (d: number[]) => sum(d.map((i) => fuel[i]));
  return {
    instrument: 'spire',
    furnaces: capacity.map((rate, i) => ({ rate, fuel: fuel[i] })),
    gauges: (d) => [
      { label: 'Capacity', value: rate(d), target: demand },
      { label: 'Coal', value: cost(d), target: budget, limit: true },
    ],
    title,
    goal:
      'Clear ' + demand + ' requests per beat on at most ' + budget + ' coal. Light two furnaces.',
    tools: capacity.map(
      (x, i) =>
        ['Copper', 'Iron', 'Glass', 'Ember', 'Ash'][i] +
        ' · ' +
        x +
        ' per beat / ' +
        fuel[i] +
        ' coal',
    ),
    slots: 2,
    hint: 'Add the two capacities, then add the two coal costs. The first total must reach the demand. The second must stay within the coal supply.',
    readings: (d) => [
      'Capacity · ' + rate(d) + ' / ' + demand,
      'Coal · ' + cost(d) + ' / ' + budget,
      'Queue growth · +' + Math.max(0, demand - rate(d)) + ' per beat',
    ],
    wins: (d) => rate(d) >= demand && cost(d) <= budget,
    commit: 'Start the shift',
  };
}

// Sweep five alarm thresholds on one fixed cohort of travelers.
export function tribunal(
  title: string,
  penalty: number,
  alarms: number[],
  misses: number[],
): Workshop {
  const loss = alarms.map((n, i) => n + penalty * misses[i]);
  return {
    instrument: 'tribunal',
    trials: { alarms, misses, penalty },
    title,
    goal:
      'Try different alarm settings and choose the one that costs the fewest embers. A missed curse costs ' +
      penalty +
      ' embers. A false alarm costs one.',
    tools: loss.map((_, i) => 'Threshold ' + (i + 1)),
    slots: 1,
    hint: 'Raise the threshold one step. Compare the false alarms you saved with the extra curses you missed. Which setting costs fewer embers in total?',
    readings: (d) =>
      d.length
        ? [
            'Missed curses · ' + misses[d[0]],
            'False alarms · ' + alarms[d[0]],
            'Embers lost · ' + loss[d[0]],
          ]
        : ['Choose an alarm setting to see the cost. Try another to compare the same travelers.'],
    wins: (d) => loss[d[0]] === Math.min(...loss),
    commit: 'Bind the alarm',
  };
}

// Keys and bundles are both exact covers. A repeated grant is harmless,
// but an extra one changes the outcome.
export function watch(title: string, duty: string, tools: string[], slots = 2): Workshop {
  return {
    ...bundle(title, duty, tools, slots),
    goal:
      'Grant only ' +
      duty +
      ' using ' +
      slots +
      ' keys. A power can appear twice. Any extra power opens a door to the Prior.',
    hint: 'Read every power on both keys. Compare the combined list with the three powers you need. Remove a key if it adds anything else.',
    commit: 'Release the scribe',
  };
}

function bundle(title: string, duty: string, tools: string[], slots = 2): Workshop {
  const required = duty.split(' + ');
  const grants = (d: number[]) => [...new Set(d.flatMap((i) => tools[i].split(' + ')))];
  return {
    instrument: 'watch',
    title,
    goal:
      'Collect exactly ' +
      duty +
      ' in ' +
      slots +
      ' bundles. Repeated marks are fine. Leave every other mark behind.',
    tools,
    slots,
    hint: 'Look for a mark that occurs only once, then cover the gaps without adding unwanted marks.',
    readings: (d) => [
      'Selected · ' + (grants(d).join(', ') || 'None'),
      'Missing · ' + (required.filter((x) => !grants(d).includes(x)).join(', ') || 'None'),
    ],
    wins: (d) =>
      grants(d).length === required.length && required.every((x) => grants(d).includes(x)),
    commit: 'Bind the bundles',
  };
}

// Show every case after each edit, including unexpected admissions and refusals.
export function gate(
  title: string,
  tools: string[],
  cases: [name: string, evidence: string, tests: number[], shouldAdmit: boolean][],
  hint: string,
  commit = 'Seal the gate',
): Workshop {
  const admits = (draft: number[], tests: number[]) => draft.every((i) => tests.includes(i));
  const allowed = cases.filter((row) => row[3]).map(([name]) => name);
  return {
    instrument: 'gate',
    title,
    goal: 'Admit only ' + allowed.join(' and ') + '. Choose two tests. Both must pass.',
    hint,
    tools,
    slots: 2,
    readings: (draft) =>
      cases.map(
        ([name, detail, tests]) =>
          (admits(draft, tests) ? 'Admit' : 'Hold') + ' · ' + name + ' — ' + detail,
      ),
    wins: (draft) => cases.every(([, , tests, expected]) => admits(draft, tests) === expected),
    commit,
  };
}

export function accepts(board: Workshop, draft: number[]) {
  return (
    draft.length === board.slots &&
    new Set(draft).size === draft.length &&
    draft.every((i) => Number.isInteger(i) && i >= 0 && i < board.tools.length) &&
    board.wins(draft)
  );
}

// Used for deterministic test runs and content checks, never sent to players.
export function solution(board: Workshop, draft: number[] = []): number[] | undefined {
  if (draft.length === board.slots) return accepts(board, draft) ? draft : undefined;
  for (let i = 0; i < board.tools.length; i++) {
    if (draft.includes(i)) continue;
    const valid = solution(board, [...draft, i]);
    if (valid) return valid;
  }
  return undefined;
}

export function workshopFrame(
  board: Workshop,
  draft: number[],
  prefix: number[],
  final = false,
): Frame {
  const full = draft.length === board.slots;
  return {
    title: board.title,
    workshop: true,
    trials: board.trials,
    furnaces: board.furnaces,
    slots: board.slots,
    instrument: board.instrument,
    gauges: board.gauges?.(draft),
    danger: full && !accepts(board, draft),
    hint: board.hint,
    guidance: board.goal,
    lines: board.readings(draft),
    progress: (board.ordered ? 'Chain' : 'Equipped') + ' · ' + draft.length + ' / ' + board.slots,
    actions: [
      ...board.tools.map((label, i) => {
        const active = draft.includes(i);
        return {
          label,
          active,
          position: board.ordered && active ? draft.indexOf(i) + 1 : undefined,
          disabled: full && !active && board.slots !== 1,
          moves: [
            ...prefix,
            ...(active ? draft.filter((x) => x !== i) : board.slots === 1 ? [i] : [...draft, i]),
          ],
        };
      }),
      { label: 'Clear', control: 'utility', moves: prefix, disabled: !draft.length },
      {
        label: board.commit,
        control: 'confirm',
        disabled: !full,
        submit: final,
        moves: [...prefix, ...draft, ...(final ? [] : [6])],
      },
    ],
  };
}
