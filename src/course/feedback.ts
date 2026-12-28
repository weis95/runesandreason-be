import { hearing, schedule, type Incident } from './incident.js';
import { workGuides } from './inventions.js';

export function leadFor(b: Incident): string {
  switch (b.kind) {
    case 'field': {
      const f = b.field;
      if (f.device === 'work') return workGuides[f.puzzle.mode].lead;
      if (f.device === 'loom')
        return (
          'Follow one connection from left to right. Read what happens at the destination before you move on. ' +
          b.hint
        );
      if (f.device === 'dial')
        return (
          'Keep one setting fixed. Change the other until “' +
          f.units[0] +
          '” is at most ' +
          f.goals[0] +
          '. Now check whether “' +
          f.units[1] +
          '” is also at most ' +
          f.goals[1] +
          '.'
        );
      if (f.device === 'wake')
        return (
          'Read the route from the start. If a stop needs something you have yet to collect, change the order. ' +
          b.hint
        );
      return (
        (f.press
          ? 'Read the pieces in the order you put them into the press. '
          : 'Open the records before deciding which to pin. ') + b.hint
      );
    }
    case 'sort':
      return 'Read one card at a time. Which fact on it rules out one of the groups? ' + b.hint;
    case 'dispatch':
      return 'Find the call with the least time to spare. Subtract the time it takes from its deadline to find the latest it can start.';
    case 'hearing':
      return (
        'Multiply the misses by ' +
        b.penalty +
        ', then add the false alarms. Compare the total for two neighboring settings and leave the cheaper one selected.'
      );
    case 'experiment':
      return (
        'Keep “' +
        b.axes[0] +
        '” fixed while you try each setting for “' +
        b.axes[1] +
        '”. If none meets both targets, change the first setting and repeat.'
      );
    case 'compare':
      return (
        'Rule out anything above ' +
        b.limit +
        ' for “' +
        b.units[1] +
        '”. Of the remaining runs, pick the one with the ' +
        (b.maximize ? 'highest' : 'lowest') +
        ' value for “' +
        b.units[0] +
        '” last.'
      );
    case 'evidence':
      return 'Read each record by itself. Which possibilities can it rule out? Look for another record that narrows the list further.';
    case 'ward':
      return 'Start with someone who should pass. Remove any check they would fail. Test the checks left against someone who must be stopped.';
    case 'sequence':
      return 'Find a step that needs something from a previous step. Put those two in order, then work backward to what has to happen first.';
    case 'mask':
      return (
        'Read just the words you kept. Would someone who heard only those words know exactly what to do? ' +
        b.hint
      );
    case 'carve':
      return (
        'Work backward from the last letter of “' +
        b.target +
        '”. Find a piece that fits the end and check how many spaces are left for the beginning.'
      );
  }
}

function readings(b: Extract<Incident, { kind: 'experiment' }>, m: number[]) {
  if (!b.settings[0][m[0]] || !b.settings[1][m[1]]) return;
  return b.readings[m[0] * b.settings[1].length + m[1]];
}

// Grading stays in the challenge. Describe the submitted route, including equivalent solutions.
export function explainAnswer(b: Incident, m: number[]): string {
  switch (b.kind) {
    case 'field': {
      const f = b.field;
      if (f.device === 'work') return workGuides[f.puzzle.mode].why;
      if (f.device === 'dial') {
        const v = f.readings[m[0] * f.marks[1].length + m[1]];
        switch (f.style) {
          case 'slope':
            return `Your adjustment brought the prediction to ${v[1]} boats. Six came home. The difference was one boat, so the squared error was 1 × 1 = 1.`;
          case 'race':
            return `The west worker could send 40 pieces per second. ${m[1] ? 'Priming the worker removed the wait at the start.' : 'The cold start added half a second.'} The delivery took ${v[0] / 10} ${v[0] === 10 ? 'second' : 'seconds'} and used ${v[1]} of the five pieces of coal available.`;
          case 'tower':
            return `The source cost ${v[0] - 4} ${v[0] === 5 ? 'coin' : 'coins'} and included the flood clause. The complete reply cost four coins and kept the return address. That brought the total to ${v[0]} coins and ${v[1]} beats.`;
          case 'scale':
            return m[1] === 0
              ? 'The alarm caught every cry but stopped two safe crews. Mara’s appeal cleared one of those stops, leaving one wrongful stop and no missed calls.'
              : 'The alarm let safe crews through but missed two calls. Ren’s appeal caught one of those calls, leaving one miss and no wrongful stops.';
        }
      }
      if (f.device === 'loom')
        return (
          'Each connection sent its source to the intended destination. For example, “' +
          f.from[0] +
          '” went to “' +
          f.to[m[0]] +
          '”. ' +
          f.pulse[m[0]] +
          '.'
        );
      if (f.device === 'wake')
        return (
          'Your route began at “' +
          f.sites[m[0]][0] +
          '” and ended at “' +
          f.sites[m.at(-1)!][0] +
          '”. The order mattered because each stop prepared the next one.'
        );
      return (
        (f.press ? 'Your first piece was “' : 'Your first record was “') +
        f.sites[m[0]][0] +
        '”. ' +
        (f.press
          ? 'The pieces fit together in the order you printed them.'
          : '“' + f.sites[m.at(-1)!][0] + '” supplied the other piece of evidence you needed.')
      );
    }
    case 'sort':
      return b.bins
        .map((bin, i) => {
          const count = m.filter((n) => n === i).length;
          return `You filed ${count} ${count === 1 ? 'card' : 'cards'} under “${bin}”.`;
        })
        .join(' ');
    case 'sequence':
      return (
        'You started with “' +
        b.items[m[0]] +
        '”. That put the steps in the order needed to finish with “' +
        b.items[m.at(-1)!] +
        '”.'
      );
    case 'mask':
      return (
        'The reader saw “' +
        [...m]
          .sort((a, c) => a - c)
          .map((n) => b.items[n])
          .join(' ') +
        '”. Those ' +
        m.length +
        ' pieces carried the information needed for this step.'
      );
    case 'carve':
      return (
        'You joined ' +
        m.map((n) => '“' + b.items[n] + '”').join(' + ') +
        ' to spell “' +
        b.target +
        '”. Each piece used one slot, so the whole word fit in ' +
        m.length +
        ' slots.'
      );
    case 'evidence':
      return m.map((n) => b.notes[n]).join(' ');
    case 'ward':
      return (
        'You required both “' +
        b.items[m[0]] +
        '” and “' +
        b.items[m[1]] +
        '”. Every allowed case passed both checks. Each blocked case failed at least one.'
      );
    case 'experiment': {
      const [first, second] = readings(b, m)!;
      if (b.demonstration?.kind === 'voices')
        return `The mirror recognized ${first} of the ${b.demonstration.total} new voices and gave ${second} wrong ${second === 1 ? 'name' : 'names'}. It needed at least ${b.limits[0]} correct answers and could make at most ${b.limits[1]} ${b.limits[1] === 1 ? 'mistake' : 'mistakes'}.`;
      if (b.demonstration?.kind === 'mix')
        return `The west bank contributed ${first}% of the signal. That left ${second}% for the other two sources together, enough for a warning to get through.`;
      if (b.demonstration?.kind === 'urn')
        return `You allowed ${first} possible symbols in each draw and limited the chant to ${second} draws. The chant fit even though the pool held several choices.`;
      if (b.metrics[0] === 'Cries caught')
        return `The watch caught ${first} real cries and raised ${second} false alarms. You needed to catch at least ${b.limits[0]} cries while keeping false alarms at or below ${b.limits[1]}.`;
      return b.metrics
        .map(
          (name, i) =>
            `For “${name}” you needed ${b.minimize[i] ? 'at most' : 'at least'} ${b.limits[i]} and got ${i === 0 ? first : second}.`,
        )
        .join(' ');
    }
    case 'dispatch': {
      const run = schedule(b.jobs, b.workers, m);
      const tightest = run.reduce((a, j) => (j.due - j.finish < a.due - a.finish ? j : a));
      return (
        'Every call finished on time. “' +
        tightest.name +
        '” had the least time to spare. It finished at beat ' +
        tightest.finish +
        ' with a deadline of ' +
        tightest.due +
        '.'
      );
    }
    case 'hearing': {
      const run = hearing(b.cases, b.penalty, m[1]);
      return (
        'At threshold ' +
        m[1] +
        ', the bell missed ' +
        run.missed +
        (run.missed === 1 ? ' danger' : ' dangers') +
        ' and raised ' +
        run.falseAlarms +
        (run.falseAlarms === 1 ? ' false alarm.' : ' false alarms.') +
        ' With a penalty of ' +
        b.penalty +
        ' per miss, the total came to ' +
        run.loss +
        '. No other setting cost less.'
      );
    }
    case 'compare': {
      const [value, cost] = b.readings[m[1]];
      return (
        'Your final choice, “' +
        b.items[m[1]] +
        '”, scored ' +
        value +
        ' for “' +
        b.units[0] +
        '”. That was the ' +
        (b.maximize ? 'highest' : 'lowest') +
        ' result within the limit for “' +
        b.units[1] +
        '”. ' +
        (b.limit === 0
          ? 'You used a complete set of observations.'
          : `Your reading was ${cost} and the limit was ${b.limit}.`)
      );
    }
  }
}

export function retryAdvice(b: Incident, m: number[]): string {
  if (b.kind === 'experiment') {
    const values = readings(b, m);
    const i = values?.findIndex((value, k) =>
      b.minimize[k] ? value > b.limits[k] : value < b.limits[k],
    );
    if (values && i !== undefined && i >= 0)
      return (
        'You got ' +
        values[i] +
        ' for “' +
        b.metrics[i] +
        '”. You need ' +
        (b.minimize[i] ? 'at most ' : 'at least ') +
        b.limits[i] +
        '. ' +
        b.hint
      );
  }
  if (b.kind === 'ward' && m.length === 2) {
    const fail = b.cases.find(
      ([, tests, allowed]) => m.every((n) => tests.includes(n)) !== allowed,
    );
    if (fail)
      return (
        'Your checks ' +
        (fail[2]
          ? 'blocked “' + fail[0] + '”, which should pass.'
          : 'allowed “' + fail[0] + '”, which should be blocked.') +
        ' ' +
        b.hint
      );
  }
  if (b.kind === 'dispatch' && m.length && m.every((n) => b.jobs[n])) {
    const late = schedule(b.jobs, b.workers, m).find((job) => job.finish > job.due);
    if (late)
      return (
        '“' +
        late.name +
        '” finishes at beat ' +
        late.finish +
        ' but is due at ' +
        late.due +
        '. Try starting it earlier or freeing a worker sooner.'
      );
  }
  if (b.kind === 'compare' && b.readings[m[1]]) {
    const cost = b.readings[m[1]][1];
    if (cost > b.limit)
      return (
        'Your last choice reached ' +
        cost +
        ' for “' +
        b.units[1] +
        '”. The limit is ' +
        b.limit +
        '. Try another choice within that limit.'
      );
    return leadFor(b);
  }
  if (b.kind === 'hearing' && m.length === 2) {
    const run = hearing(b.cases, b.penalty, m[1]);
    return 'Threshold ' + m[1] + ' cost ' + run.loss + ' in total. ' + leadFor(b);
  }
  return b.hint;
}
