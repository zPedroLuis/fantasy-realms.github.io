cursedHoardItems = false;
cursedHoardSuits = false;

$(document).ready(function () {
  assertScoreByName(['Blizzard', 'Great Flood', 'Elven Archers'], 35);
  assertScoreByName(['Smoke', 'Dwarvish Infantry', 'War Dirigible'], 50);
  assertScoreByName(['Candle', 'Smoke', 'Dwarvish Infantry', 'War Dirigible'], 44);
  assertScoreByCode('FR21,FR24,FR25,FR31,FR32,FR43,FR46+', 265);
  assertScoreByCode('FR06,FR07,FR08,FR09,FR10,FR11,FR26+', 326);
  assertScoreByCode('FR18,FR22,FR31,FR32,FR43,FR46,FR47+', 351, 'Max score without special cards?');
  assertScoreByCode('FR01,FR08,FR13,FR14,FR15,FR16,FR52+FR52:FR11', 260, 'Rulebook example I')
  assertScoreByCode('FR03,FR17,FR32,FR43,FR46,FR47,FR49+FR49:FR47:Wizard', 380, 'Rulebook example II');
  assertScoreByCode('FR03,FR17,FR28,FR38,FR43,FR46,FR47,FR49+FR49:FR03:Leader', 397, 'Best hand ever?');
  assertScoreByCode('FR02,FR03,FR05,FR17,FR26,FR28,FR47,FR49+FR49:FR17:Land', 388, 'Second best');
  assertScoreByCode('FR03,FR17,FR28,FR32,FR43,FR46,FR47,FR49+FR49:FR03:Army', 388, 'Second best');
  assertScoreByCode('FR28,FR29,FR31,FR32,FR34,FR35,FR51,FR53+FR51:FR31,FR53:FR29', -74, 'Worst hand ever?');
  assertScoreByCode('FR37,FR53+FR53:FR37', 0, '2 Basilisks should blank eachother');
  assertScoreByCode('FR24,FR53+FR53:FR24', 26, '2 Dwarvish Infantries should penalty eachother');
  assertScoreByCode('FR09,FR12,FR16,FR37+FR09:FR16', 95, 'Island can be used even when blanked');
  assertScoreByCode('FR10,FR53+FR53:FR10', 23, 'Elementals count their Doppelgänger');
  assertScoreByCode('FR26,FR27,FR30,FR36,FR38,FR39,FR40+', 193, 'Collector can score multiple sets');
  assertScoreByCode('FR26,FR46,FR47,FR51,FR53+FR51:FR46,FR53:FR46', 20, 'Collector does not score duplicated cards');
  assertScoreByCode('FR22,FR31,FR36,FR43,FR44,FR46,FR47+', 206, 'Gem of Order can score multiple sets');
  assertScoreByCode('FR46,FR47,FR02,FR05,FR25,FR32+', 105, 'Gem of Order can score multiple identical sets')
  assertScoreByCode('FR16,FR49,FR11,FR12+FR49:FR12:flood', 11, 'Blanking I');
  assertScoreByCode('FR12,FR08,FR16,FR49+FR49:FR12:beast', 3, 'Blanking II');
  assertScoreByCode('FR49,FR41,FR37,FR21+FR49:FR37:flood', 73, 'Blanking III');
  assertScoreByCode('FR49,FR41,FR24,FR22+FR49:FR24:flood', 56, 'Blanking IV');
  assertScoreByCode('FR49,FR41,FR06,FR08,FR22+FR49:FR08:wizard', 82, 'Blanking V');
  assertScoreByCode('FR08,FR12,FR16+', 65, 'Blanking cycle (base case) - Rulebook Q&A'); // Blizzard: 30 - 5  + Wildfire: 40 = 65
  assertScoreByCode('FR02,FR08,FR12,FR16+', 62, 'Blanking cycle (with cavern) - Rulebook Q&A'); // Blizzard: 30 + Flood: 32 = 62
  assertScoreByCode('FR08,FR12,FR16,FR49+FR49:FR12:beast', 3, 'Blanking cycle (with book changing Blizzard to beast)'); // Assuming cycle blanks itself, only book is active
  assertScoreByCode('FR02,FR08,FR12,FR16,FR49+FR49:FR12:beast', 9, 'Blanking cycle (with cavern and book)'); // Cycle blanks itself. Cavern isn't blanked : 6 + book 3 = 9
  assertScoreByCode('FR49,FR41,FR45,FR23,FR15+FR49:FR45:flood', 24, 'War Dirigible and Warship are blanked');
  assertScoreByCode('FR49,FR41,FR45+FR49:FR45:flood', 61, 'War Dirigible does not need Army when Army cleared from penalty');
  assertScoreByCode('FR49,FR45,FR25+FR49:FR25:land', 53, 'War Dirigible does not need Army when Army cleared from penalty');
  assertScoreByCode('FR21,FR45,FR13+', 47, 'War Dirigible + Smoke');
  assertScoreByCode('FR21,FR13,FR45+', 47, 'Smoke + War Dirigible');
  deck.enableCursedHoardSuits();
  cursedHoardSuits = true;
  assertScoreByCode('CH10,FR41,FR10,FR07,FR22,FR23+', 114);
  assertScoreByCode('CH08,FR32,FR37+CH08:FR32', 57, 'Angel');
  // Phoenix
  assertScoreByCode('FR55,FR37,FR16,FR11,CH08,FR49+CH08:FR16,FR49:FR37:wizard', 116, 'Phoenix can not be blanked by any card except Floods');
  assertScoreByCode('FR55,CH10+', 59, 'Phoenix can not be blanked by Demon');
  assertScoreByCode('FR55,CH10,FR18,FR15+', 87, 'Phoenix prevents blanking by Demon because of its bonus');
  assertScoreByCode('CH18,FR55,FR27+', 41, 'Great Flood can still blank a Phoenix since it is a Flood');
  assertScoreByCode('FR55,FR45,FR22+', 59, 'Phoenix can not blank any other card');
  assertScoreByCode('FR55,FR02,CH17,FR15,FR22,FR26,FR11+', 114, 'Phoenix also counts as a Weather');
  assertScoreByCode('FR55,FR13,FR20,FR17,FR26+', 94, 'Phoenix also counts as a Flame');
  assertScoreByCode('FR55,FR20,FR17,FR26,FR19,FR15,FR14,FR13+', 252, 'Phoenix is a Flame and a Weather at the same time');
  assertScoreByCode('FR55,FR30+', 29, 'Phoenix gives double bonus for Enchantress');
  assertScoreByCode('FR55,FR12+', 34, 'Phoenix gives double penalty for Blizzard');
  assertScoreByCode('FR55,CH21,FR15+', 35, 'Bonus of Phoenix prevents bonus of World Tree');
  assertScoreByCode('FR55,FR20,FR15,CH22,FR53,FR26,FR27+CH22:FR55,FR53:FR55', 109, 'Copy of a Phoenix only counts as a Beast');
  // Phoenix (Promo)
  assertScoreByCode('FR55P,FR02,CH17,FR15,FR22,FR26,FR11+', 114, 'Phoenix (Promo) also counts as a Weather');
  assertScoreByCode('FR55P,FR13,FR20,FR17,FR26+', 94, 'Phoenix (Promo) also counts as a Flame');
  assertScoreByCode('FR55P,FR20,FR17,FR26,FR19,FR15,FR14,FR13+', 252, 'Phoenix (Promo) is a Flame and a Weather at the same time');
  assertScoreByCode('FR55P,FR30+', 29, 'Phoenix (Promo) gives double bonus for Enchantress');
  assertScoreByCode('FR55P,FR12+', 34, 'Phoenix (Promo) gives double penalty for Blizzard');
  assertScoreByCode('FR55P,CH21,FR15+', 35, 'Bonus of Phoenix (Promo) prevents bonus of World Tree');
  assertScoreByCode('FR55P,FR20,FR15,CH22,FR53,FR26,FR27+CH22:FR55,FR53:FR55P', 109, 'Copy of a Phoenix (Promo) only counts as a Beast');
  assertScoreByCode('FR55P,FR10,FR20,FR15,FR36,FR38,FR26,CH05+', 132, 'Phoenix (Promo) retains suits when blanked');
  deck.disableCursedHoardSuits();
  cursedHoardSuits = false;
  assertAdvisor();
});

function assertAdvisor() {
  const cards = ['FR21', 'FR24', 'FR25', 'FR31', 'FR32', 'FR43', 'FR46'];
  const exchange = advisorRecommend({ hand: cards, items: [], table: ['FR23'], candidates: ['FR23'], drawn: false });
  assertAdvisorCase(exchange.baseline.score === 265 && exchange.best.incoming === 'FR23' &&
    exchange.best.outgoing === 'FR25' && exchange.best.score === 273, 'Best table exchange');

  const draw = advisorRecommend({ hand: cards, items: [], table: [], candidates: ['FR50'], drawn: true });
  assertAdvisorCase(draw.best.outgoing === 'FR50' && draw.best.score === 265, 'Discard a bad draw');

  const magic = advisorBestScore(['FR03', 'FR17', 'FR31', 'FR32', 'FR43', 'FR46', 'FR49'], [], []);
  assertAdvisorCase(magic.score === 233 && magic.actions.FR49[0] === 'FR03' &&
    magic.actions.FR49[1] === 'wizard', 'Optimize special actions');

  const bookHand = ['FR49', 'FR34', 'FR12', 'FR05', 'FR10', 'FR15', 'FR45'];
  const emptyTable = advisorRecommend({ hand: bookHand, items: [], table: [], candidates: [], drawn: false });
  assertAdvisorCase(emptyTable.best === null && emptyTable.baseline.score === 75 &&
    emptyTable.baseline.actions.FR49 && emptyTable.baseline.actions.FR49.join(':') === 'FR34:land',
    'Optimize the book with an empty table');
  const bookExchange = advisorRecommend({
    hand: bookHand, items: [], table: ['FR01', 'FR21'], candidates: ['FR01', 'FR21'], drawn: false
  });
  assertAdvisorCase(bookExchange.baseline.actions.FR49 &&
    bookExchange.baseline.actions.FR49.join(':') === 'FR34:land' && bookExchange.best &&
    bookExchange.best.incoming === 'FR21' && bookExchange.best.outgoing === 'FR15' &&
    bookExchange.best.score === 131 && bookExchange.best.actions.FR49 &&
    bookExchange.best.actions.FR49.join(':') === 'FR12:army',
    'Optimize the book independently for the current hand and the best exchange');

  const necromancerHand = ['FR28', 'FR21', 'FR24', 'FR31', 'FR32', 'FR43', 'FR46'];
  const necromancerExchange = advisorRecommend({
    hand: necromancerHand, items: [], table: ['FR23', 'FR40'], candidates: ['FR23', 'FR40'], drawn: false
  });
  assertAdvisorCase(necromancerExchange.baseline.score === 221 && necromancerExchange.baseline.recovery &&
    necromancerExchange.baseline.recovery.card === 'FR23' && necromancerExchange.baseline.recovery.score === 276 &&
    necromancerExchange.best && necromancerExchange.best.recovery &&
    necromancerExchange.best.incoming === 'FR23' && necromancerExchange.best.outgoing === 'FR24' &&
    necromancerExchange.best.score === 225 && necromancerExchange.best.recovery.card === 'FR24' &&
    necromancerExchange.best.recovery.score === 276 &&
    advisorBetterOutcome(necromancerExchange.best, necromancerExchange.baseline),
    'Break projected-score ties by immediate score and consider the discarded card for recovery');

  const discardNecromancer = advisorRecommend({
    hand: ['FR28', 'FR19', 'FR45', 'FR02', 'FR48', 'FR26', 'FR33'],
    items: [], table: ['FR34', 'FR13', 'FR18'], candidates: ['FR34', 'FR13', 'FR18'], drawn: false
  });
  assertAdvisorCase(discardNecromancer.baseline.recovery && discardNecromancer.baseline.recovery.score === 59 &&
    discardNecromancer.best && discardNecromancer.best.incoming === 'FR13' &&
    discardNecromancer.best.outgoing === 'FR28' && discardNecromancer.best.score === 113 &&
    !discardNecromancer.best.recovery, 'Discard the Necromancer when the projected score is better without it');

  const takeNecromancer = advisorRecommend({
    hand: ['FR14', 'FR43', 'FR39', 'FR08', 'FR32', 'FR40', 'FR35'],
    items: [], table: ['FR28', 'FR16', 'FR02'], candidates: ['FR28', 'FR16', 'FR02'], drawn: false
  });
  assertAdvisorCase(takeNecromancer.best && takeNecromancer.best.incoming === 'FR28' &&
    takeNecromancer.best.outgoing === 'FR32' && takeNecromancer.best.recovery &&
    takeNecromancer.best.recovery.card === 'FR32' && takeNecromancer.best.recovery.score === 123,
    'Evaluate taking the Necromancer and later recovering the discarded card');

  const badRecovery = advisorBestOutcome(necromancerHand, [], ['FR37']);
  const fullHand = advisorBestOutcome(necromancerHand.concat(['FR23']), [], ['FR40']);
  assertAdvisorCase(!badRecovery.recovery && badRecovery.score === 221 && !fullHand.recovery,
    'Skip harmful recoveries and do not add a second extra card');

  const futureBook = advisorBestOutcome(['FR28', 'FR01', 'FR02', 'FR03', 'FR04', 'FR05', 'FR49'], [], ['FR21', 'FR31']);
  assertAdvisorCase(futureBook.actions.FR49 && futureBook.actions.FR49[0] === 'FR05' &&
    futureBook.recovery && futureBook.recovery.card === 'FR21' &&
    futureBook.recovery.actions.FR49 && futureBook.recovery.actions.FR49[0] === 'FR21',
    'Keep current and projected special actions separate');
  const futureExchange = advisorRecommend({
    hand: ['FR28', 'FR01', 'FR02', 'FR03', 'FR04', 'FR05', 'FR49'],
    items: [], table: ['FR21', 'FR31'], candidates: ['FR21', 'FR31'], drawn: false
  });
  assertAdvisorCase(futureExchange.best && futureExchange.baseline.recovery && futureExchange.best.recovery &&
    futureExchange.best.score < futureExchange.baseline.score &&
    futureExchange.best.recovery.score > futureExchange.baseline.recovery.score,
    'Prefer the best projected score even if the immediate score decreases');
  const futureTarget = advisorRecommend({
    hand: ['FR28', 'FR49', 'FR34', 'FR12', 'FR05', 'FR10', 'FR15'],
    items: [], table: ['FR21', 'FR33'], candidates: ['FR21', 'FR33'], drawn: false
  });
  assertAdvisorCase(futureTarget.best && futureTarget.best.actions.FR49 &&
    futureTarget.best.actions.FR49.join(':') === 'FR28:land' && futureTarget.best.recovery &&
    futureTarget.best.recovery.card === 'FR33' && futureTarget.best.recovery.actions.FR49 &&
    futureTarget.best.recovery.actions.FR49.join(':') === 'FR33:land',
    'Do not apply a special action targeting a card that is only in the projection');

  deck.enableCursedHoardSuits();
  cursedHoardSuits = true;
  const undead = advisorBestScore(['CH12', 'FR21'], [], ['FR24', 'FR01']);
  assertAdvisorCase(undead.score === 24, 'Score cards on the table');
  const undeadDraw = advisorRecommend({ hand: ['CH12', 'FR21'], items: [], table: [], candidates: ['FR24'], drawn: true });
  assertAdvisorCase(undeadDraw.best.outgoing === 'FR21' && undeadDraw.best.score === 27,
    'Count the discarded card when scoring the resulting hand');
  const undeadRecovery = advisorBestOutcome(['CH20', 'CH12', 'FR21', 'FR22', 'FR23', 'FR24', 'FR31', 'FR32'], [], ['CH11']);
  assertAdvisorCase(undeadRecovery.score === 250 && undeadRecovery.recovery &&
    undeadRecovery.recovery.card === 'CH11' && undeadRecovery.recovery.score === 256,
    'Recover an undead card and remove it from the discard when scoring');
  const invalid = advisorHand(['FR01', 'FR02', 'FR04', 'FR05', 'FR07', 'FR10', 'FR11', 'FR12', 'CH20'], []);
  assertAdvisorCase(!advisorValidHand(invalid), 'Reject an extra Necromancer card without a valid target');
  deck.disableCursedHoardSuits();
  cursedHoardSuits = false;
}

function assertAdvisorCase(passed, message) {
  $('#tests').append($('<li>').addClass('list-group-item ' + (passed ? 'list-group-item-success' : 'list-group-item-danger'))
    .text((passed ? 'TEST SUCCESS: ' : 'TEST FAILED: ') + message));
}

function assertScoreByName(cardNames, expectedScore, message) {
  hand.clear();
  for (const cardName of cardNames) {
    hand.addCard(deck.getCardByName(cardName));
  }
  assertScore(hand, expectedScore, message);
}

function assertScoreByCode(code, expectedScore, message) {
  hand.clear();
  hand.loadFromString(code);
  assertScore(hand, expectedScore, message);
}

function assertScore(hand, expectedScore, message) {
  var score = hand.score();
  if (score === expectedScore) {
    $('#tests').append('<li class="list-group-item list-group-item-success"><b>TEST SUCCESS</b> &nbsp;<a href="index.html?hand=' +
      hand.toString() + '">' + hand.cardNames().join() + '</a>&nbsp; scored ' + score + ' points' +
      (message ? ':&nbsp;<b>' + message + '</b>' : '') + '</li>');
  } else {
    $('#tests').append('<li class="list-group-item list-group-item-danger"><b>TEST FAILED:</b> &nbsp;<a href="index.html?hand=' +
      hand.toString() + '">' + hand.cardNames().join() + '</a>&nbsp; scored ' + score + ' points (expected: ' + expectedScore + ')' +
      (message ? ':&nbsp;<b>' + message + '</b>' : '') + '</li>');
  }
}
