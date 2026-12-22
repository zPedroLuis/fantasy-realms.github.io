function advisorHand(cardIds, itemIds) {
  const result = new Hand();
  for (const id of cardIds) {
    result.cardsInHand[id] = new CardInHand(deck.getCardById(id));
  }
  for (const id of itemIds) {
    result.cursedItems[id] = new CardInHand(deck.getCardById(id));
  }
  return result;
}

function advisorValidHand(candidate) {
  if (candidate.size() > candidate.limit()) {
    return false;
  }
  if (candidate.size() <= candidate._limitWithoutNecromancer()) {
    return true;
  }
  return [NECROMANCER, CH_NECROMANCER].some(function (id) {
    const necromancer = candidate.getCardById(id);
    return necromancer && candidate.cards().some(function (card) {
      return card.id !== id && necromancer.relatedSuits.includes(card.card.suit);
    });
  });
}

function advisorDiscard(cardIds) {
  const result = new Discard();
  for (const id of cardIds) {
    result.discardedCards[id] = deck.getCardById(id);
  }
  return result;
}

function advisorBestScore(cardIds, itemIds, discardIds, visitScore) {
  const candidate = advisorHand(cardIds, itemIds);
  const table = advisorDiscard(discardIds);
  const actionCards = ACTION_ORDER.filter(function (id) {
    return candidate.getCardById(id) !== undefined;
  });
  let best = null;
  const actions = {};

  function choices(id) {
    const result = [undefined];
    if (id === DOPPELGANGER || id === CH_ANGEL) {
      for (const target of candidate.cards()) {
        if (id !== DOPPELGANGER || target.id !== id) {
          result.push([target.id]);
        }
      }
    } else if ([MIRAGE, CH_MIRAGE, SHAPESHIFTER, CH_SHAPESHIFTER].includes(id)) {
      const suits = candidate.getCardById(id).relatedSuits;
      for (const card of Object.values(deck.cards)) {
        if (suits.includes(card.suit)) {
          result.push([card.id]);
        }
      }
    } else if (id === BOOK_OF_CHANGES) {
      for (const target of candidate.cards()) {
        if (target.id !== id && target.id !== PHOENIX) {
          for (const suit of deck.suits()) {
            result.push([target.id, suit]);
          }
        }
      }
    } else if (id === ISLAND) {
      for (const target of candidate.cards()) {
        if (target.id !== id) {
          result.push([target.id]);
        }
      }
    }
    return result;
  }

  const options = actionCards.map(choices);
  function evaluate(index) {
    if (index < actionCards.length) {
      const id = actionCards[index];
      for (const choice of options[index]) {
        actions[id] = choice;
        evaluate(index + 1);
      }
      return;
    }
    for (const id of actionCards) {
      candidate.getCardById(id).actionData = actions[id];
    }
    const score = candidate.score(table);
    if (visitScore !== undefined) {
      visitScore(score, candidate);
    }
    if (best === null || score > best.score) {
      const bestActions = {};
      for (const id of actionCards) {
        const action = candidate.getCardById(id).actionData;
        if (action !== undefined) {
          bestActions[id] = action.slice();
        }
      }
      best = { score: score, actions: bestActions };
    }
  }
  evaluate(0);
  return best;
}

function advisorBestOutcome(cardIds, itemIds, discardIds) {
  const result = advisorBestScore(cardIds, itemIds, discardIds);
  const candidate = advisorHand(cardIds, itemIds);
  const necromancer = [NECROMANCER, CH_NECROMANCER].find(function (id) {
    return candidate.getCardById(id) !== undefined;
  });
  if (!necromancer || candidate.size() >= candidate.limit()) {
    return result;
  }
  const suits = candidate.getCardById(necromancer).relatedSuits;
  for (const id of discardIds) {
    const card = deck.getCardById(id);
    if (card.cursedItem || cardIds.includes(id) || !suits.includes(card.suit)) {
      continue;
    }
    const extendedIds = cardIds.concat([id]);
    if (!advisorValidHand(advisorHand(extendedIds, itemIds))) {
      continue;
    }
    const table = discardIds.filter(function (discardedId) { return discardedId !== id; });
    const projected = advisorBestScore(extendedIds, itemIds, table);
    if (projected.score > advisorOutcomeScore(result)) {
      result.recovery = { card: id, score: projected.score, actions: projected.actions };
    }
  }
  return result;
}

function advisorOutcomeScore(result) {
  return result.recovery ? result.recovery.score : result.score;
}

function advisorBetterOutcome(candidate, other) {
  const difference = advisorOutcomeScore(candidate) - advisorOutcomeScore(other);
  return difference > 0 || (difference === 0 && candidate.score > other.score);
}

function advisorRecommend(input) {
  const baseline = advisorBestOutcome(input.hand, input.items, input.table);
  let best = null;
  for (const incoming of input.candidates) {
    const discards = input.drawn ? [incoming].concat(input.hand) : input.hand;
    for (const outgoing of discards) {
      const cards = input.hand.filter(function (id) { return id !== outgoing; });
      if (incoming !== outgoing) {
        cards.push(incoming);
      }
      const candidate = advisorHand(cards, input.items);
      if (!advisorValidHand(candidate)) {
        continue;
      }
      const table = input.table.filter(function (id) { return id !== incoming; });
      table.push(outgoing);
      const result = advisorBestOutcome(cards, input.items, table);
      if (best === null || advisorBetterOutcome(result, best)) {
        best = {
          incoming: incoming,
          outgoing: outgoing,
          score: result.score,
          actions: result.actions,
          recovery: result.recovery
        };
      }
    }
  }
  return { baseline: baseline, best: best };
}
