function advisorV2Rank(catalog, input) {
  const handIds = new Set(input.hand);
  const tableIds = new Set(input.table);
  const opponentIds = new Set(input.opponents);
  const latePenalty = Math.max(0, input.table.length - 6) * 2;

  const objectives = catalog.map(function (entry) {
    const cards = entry[1].split('+')[0].split(',');
    const held = cards.filter(id => handIds.has(id));
    const table = cards.filter(id => tableIds.has(id));
    const opponents = cards.filter(id => opponentIds.has(id));
    const unknown = cards.filter(id => !handIds.has(id) && !tableIds.has(id) && !opponentIds.has(id));
    return {
      score: entry[0],
      code: entry[1],
      recovery: entry[2],
      endgameExtra: Boolean(entry[3]),
      cards: cards,
      held: held,
      table: table,
      opponents: opponents,
      unknown: unknown,
      rank: held.length * 20 + table.length * 12 - opponents.length * (22 + latePenalty) -
        unknown.length * (8 + latePenalty) + (entry[0] - 250) / 4 - (entry[2] || entry[3] ? 20 : 0)
    };
  });
  objectives.sort(function (a, b) {
    return b.rank - a.rank || b.score - a.score || a.code.localeCompare(b.code);
  });

  function related(a, b) {
    const other = new Set(b.cards);
    return a.cards.filter(id => other.has(id)).length >= Math.min(a.cards.length, b.cards.length) - 1;
  }

  const groups = [];
  const usedAlternatives = new Set();
  for (const [index, objective] of objectives.entries()) {
    if (groups.some(group => related(group.primary, objective))) {
      continue;
    }
    const alternative = objectives.slice(index + 1).find(candidate =>
      !usedAlternatives.has(candidate) &&
      related(objective, candidate)) || null;
    if (alternative) {
      usedAlternatives.add(alternative);
    }
    groups.push({ primary: objective, alternative: alternative });
    if (groups.length === 3) {
      break;
    }
  }
  return groups;
}

function advisorV2Recommend(objective, objectives, input) {
  if (input.table.length >= 10 || !input.playableHand) {
    return null;
  }
  const target = new Set(objective.cards);
  const support = function (id) {
    return objectives.filter(candidate => candidate.cards.includes(id)).length;
  };
  const exchanges = [];
  for (const incoming of input.table.filter(id => target.has(id) && !input.hand.includes(id))) {
    for (const outgoing of input.hand.filter(id => !target.has(id))) {
      if (!input.canExchange(incoming, outgoing)) continue;
      exchanges.push({
        incoming: incoming,
        outgoing: outgoing,
        incomingSupport: support(incoming),
        outgoingSupport: support(outgoing),
        score: input.scoreExchange(incoming, outgoing)
      });
    }
  }
  exchanges.sort((a, b) => b.incomingSupport - a.incomingSupport ||
    a.outgoingSupport - b.outgoingSupport || b.score - a.score ||
    a.incoming.localeCompare(b.incoming) || a.outgoing.localeCompare(b.outgoing));
  if (!exchanges.length) {
    return null;
  }
  return { incoming: exchanges[0].incoming, outgoing: exchanges[0].outgoing,
    score: exchanges[0].score };
}

function advisorV2RecommendDraw(incoming, objectives, input) {
  if (input.table.length >= 10 || !input.playableHand) return null;
  const support = id => objectives.filter(objective => objective.cards.includes(id)).length;
  const choices = input.hand.concat(incoming)
    .filter(outgoing => input.canExchange(incoming, outgoing))
    .map(outgoing => ({
      incoming: incoming,
      outgoing: outgoing,
      support: support(outgoing),
      score: input.scoreExchange(incoming, outgoing)
    }));
  choices.sort((a, b) => a.support - b.support || b.score - a.score ||
    (a.outgoing === incoming ? -1 : b.outgoing === incoming ? 1 :
      a.outgoing.localeCompare(b.outgoing)));
  return choices.length ? choices[0] : null;
}

if (typeof module !== 'undefined') {
  module.exports = { advisorV2Rank, advisorV2Recommend, advisorV2RecommendDraw };
}
