Handlebars.registerHelper('i18n', function () {
  var key = '';
  for (var arg in arguments) {
    if (typeof arguments[arg] != 'object') {
      key += arguments[arg];
    }
  }
  try {
    return jQuery.i18n.prop(key);
  } catch (e) {
    return key;
  }
});

var languages = {
  'en': 'English',
  'de': 'Deutsch',
  'es': 'Español',
  'fr': 'Français',
  'it': 'Italiano',
  'pl': 'Polski',
  'pt': 'Português',
  'ua': 'Українська',
  'cz': 'Čeština',
  'kr': '한국어',
  'ru': 'Русский',
  'zh': '简体中文',
  'zh_TW': '繁體中文'
}

$(document).ready(function () {
  const lang = localStorage.getItem('language') || 'en';
  jQuery.i18n.properties({
    name: 'Messages',
    path: 'i18n/',
    mode: 'map',
    cache: true,
    language: lang,
    async: true,
    callback: function () {
      configureSelectedPlayerCount();
      configureSelectedExpansions();
      configureSound();
      showCards();
      getDiscardFromQueryString();
      getHandFromQueryString();
      $('#ch_items').change(function () {
        toggleCursedHoardItems();
      });
      $('#ch_suits').change(function () {
        toggleCursedHoardSuits();
      });
      $('#sound_state').change(function () {
        toggleSound();
      });
      updateLabels(lang);
    }
  });
});

var click = new Audio('sound/click.mp3');
var swoosh = new Audio('sound/swoosh.mp3');
var clear = new Audio('sound/clear.mp3');
var magic = new Audio('sound/magic.mp3');
var actionId = NONE;
var bookOfChangesSelectedCard = NONE;
var bookOfChangesSelectedSuit = undefined;
var cursedHoardItems = false;
var cursedHoardSuits = false;
var playerCount = 4;
var inputDiscardArea = false;

function selectLanguage(lang) {
  localStorage.setItem('language', lang);
  jQuery.i18n.properties({
    name: 'Messages',
    path: 'i18n/',
    mode: 'map',
    cache: true,
    language: lang,
    async: true,
    callback: function () {
      swoosh.play();
      showCards();
      updateLabels(lang);
    }
  });
}

function updateLabels(lang) {
  $('#clear').attr('title', jQuery.i18n.prop('button.reset'));
  $('#lbl_ch_items').html(jQuery.i18n.prop('label.cursed-hoard.items'));
  $('#lbl_ch_suits').html(jQuery.i18n.prop('label.cursed-hoard.suits'));
  $('#sound-label').html(jQuery.i18n.prop('button.sound'));
  $('#selected-language').html(languages[lang]);
  $('#language .dropdown-item').removeClass('active');
  $('#lang-' + lang).addClass('active');
  $('#advisor-open').text(jQuery.i18n.prop('advisor.open'));
  $('#advisor-draw').text(jQuery.i18n.prop('advisor.draw'));
  $('#advisor-edit').text(jQuery.i18n.prop('advisor.edit'));
  $('#advisor-close').text(jQuery.i18n.prop('advisor.close'));
  $('#advisor-v2-intro').text(jQuery.i18n.prop('advisor.v2-intro'));
  $('#advisor-v2-select-table').text(jQuery.i18n.prop('advisor.v2-select-table'));
  $('#advisor-v2-select-opponents').text(jQuery.i18n.prop('advisor.v2-select-opponents'));
  if (advisorMode) {
    renderAdvisorV2();
  }
}

function configureSelectedExpansions() {
  if (window.location.search) {
    var params = window.location.search.substring(1).split('&');
    for (var i = 0; i < params.length; i++) {
      var param = params[i].split('=');
      if (param[0] === 'expansions') {
        if (param[1].indexOf('ch_items') > -1) {
          cursedHoardItems = true;
          deck.enableCursedHoardItems();
          $('#ch_items').prop('checked', true);
        }
        if (param[1].indexOf('ch_suits') > -1) {
          cursedHoardSuits = true;
          deck.enableCursedHoardSuits();
          $('#ch_suits').prop('checked', true);
        }
        return;
      }
    }
  }
  if (localStorage.getItem('ch_items') === true || localStorage.getItem('ch_items') === 'true') {
    cursedHoardItems = true;
    deck.enableCursedHoardItems();
    $('#ch_items').prop('checked', true);
  }
  if (localStorage.getItem('ch_suits') === true || localStorage.getItem('ch_suits') === 'true') {
    cursedHoardSuits = true;
    deck.enableCursedHoardSuits();
    $('#ch_suits').prop('checked', true);
  }
}

function configureSound() {
  if (localStorage.getItem('sound_state') === false || localStorage.getItem('sound_state') === 'false') {
    click.muted = swoosh.muted = clear.muted = magic.muted = true;
    $('#sound_state').prop('checked', false);
  }
}

function configureSelectedPlayerCount() {
  if (window.location.search) {
    var params = window.location.search.substring(1).split('&');
    for (var i = 0; i < params.length; i++) {
      var param = params[i].split('=');
      if (param[0] === 'playerCount') {
        playerCount = param[1];
        return;
      }
    }
  }
  if (localStorage.getItem('playerCount')) {
    playerCount = localStorage.getItem('playerCount');
  }
}

function toggleCursedHoardItems() {
  cursedHoardItems = !cursedHoardItems;
  localStorage.setItem('ch_items', cursedHoardItems);
  if (cursedHoardItems) {
    deck.enableCursedHoardItems();
  } else {
    deck.disableCursedHoardItems();
  }
  reset();
}

function toggleCursedHoardSuits() {
  cursedHoardSuits = !cursedHoardSuits;
  localStorage.setItem('ch_suits', cursedHoardSuits);
  if (cursedHoardSuits) {
    deck.enableCursedHoardSuits();
  } else {
    deck.disableCursedHoardSuits();
  }
  reset();
}

function toggleSound() {
  const enabled = $('#sound_state').prop('checked');
  localStorage.setItem('sound_state', enabled);
  click.muted = swoosh.muted = clear.muted = magic.muted = !enabled;
  clear.play();
}

function setPlayerCount(count) {
  click.play();
  playerCount = count;
  localStorage.setItem('playerCount', playerCount);
  updateHandView();
}

function reset() {
  closeAdvisor();
  advisorOpponents = [];
  clear.play();
  discard.clear();
  hand.clear();
  showCards();
  updateHandView();
  actionId = NONE;
  bookOfChangesSelectedCard = NONE;
  bookOfChangesSelectedSuit = undefined;
  inputDiscardArea = false;
  $("#discard").hide();
  $("#hand").show();
}

function addToView(id) {
  if (advisorMode) {
    advisorSelectCard(id);
    return;
  }
  if (inputDiscardArea) {
    if (discard.addCard(deck.getCardById(id))) {
      click.play();
      updateDiscardAreaView();
    }
  } else {
    if ([SHAPESHIFTER, CH_SHAPESHIFTER, MIRAGE, CH_MIRAGE].includes(actionId)) {
      click.play();
      magic.play();
      var duplicator = hand.getCardById(actionId);
      duplicator.actionData = [id];
      showCards();
      updateHandView();
      actionId = NONE;
    } else if (hand.addCard(deck.getCardById(id))) {
      click.play();
      if (discard.containsId(id)) {
        discard.deleteCardById(id);
      }
      updateHandView();
      actionId = NONE;
    }
  }
}

function selectFromHand(id) {
  const card = hand.getCardById(id);
  if (card.cursedItem) {
    removeFromHand(id);
  } else if (actionId === BOOK_OF_CHANGES) {
    if (id !== BOOK_OF_CHANGES && id !== PHOENIX) {
      click.play();
      bookOfChangesSelectedCard = id;
      performBookOfChanges();
    }
  } else if (actionId === DOPPELGANGER) {
    if (id !== DOPPELGANGER) {
      actionId = NONE;
      click.play();
      magic.play();
      var doppelGanger = hand.getCardById(DOPPELGANGER);
      doppelGanger.actionData = [id];
      updateHandView();
    }
  } else if (actionId === ISLAND) {
    var selectedCard = hand.getCardById(id);
    var island = hand.getCardById(ISLAND);
    if (selectedCard.suit === 'flood' || selectedCard.suit === 'flame' || isPhoenix(selectedCard)) {
      actionId = NONE;
      click.play();
      magic.play();
      island.actionData = [id];
      updateHandView();
    }
  } else if (actionId === CH_ANGEL) {
    actionId = NONE;
    click.play();
    magic.play();
    var angel = hand.getCardById(CH_ANGEL);
    angel.actionData = [id];
    updateHandView();
  } else if (actionId === NONE) {
    removeFromHand(id);
  }
}

function removeFromHand(id) {
  swoosh.play();
  hand.deleteCardById(id);
  updateHandView();
}

function removeFromDiscard(id) {
  swoosh.play();
  discard.deleteCardById(id);
  updateDiscardAreaView();
}

function updateHandView() {
  var template = Handlebars.compile($("#hand-template").html());
  var score = hand.score(discard);
  var html = template({
    playerCards: hand.faceDownCursedItems().concat(hand.cards()),
    playerCount: playerCount,
    playerCounts: [2, 3, 4, 5, 6]
  }, {
    allowProtoMethodsByDefault: true
  });
  $('#hand').html(html);
  if (score >= 0) {
    $('#points').text(('000' + score).slice(-3));
  } else {
    $('#points').text('-' + ('000' + Math.abs(score)).slice(-3));
  }
  $('#cardCount').text(hand.size());
  $('#cardLimit').text(hand.limit());
  if (hand.empty()) {
    $('#settings').show();
  } else {
    $('#settings').hide();
  }
  updateUrl();
}

function updateDiscardAreaView() {
  var template = Handlebars.compile($("#discard-template").html());
  var score = hand.score(discard);
  var html = template({
    discard: discard.cards()
  }, {
    allowProtoMethodsByDefault: true
  });
  $('#discard').html(html);
  if (score >= 0) {
    $('#points').text(('000' + score).slice(-3));
  } else {
    $('#points').text('-' + ('000' + Math.abs(score)).slice(-3));
  }
  updateUrl();
}

function updateUrl() {
  var params = [];
  if (cursedHoardItems || cursedHoardSuits) {
    var expansions = [];
    if (cursedHoardItems) {
      expansions.push('ch_items');
    }
    if (cursedHoardSuits) {
      expansions.push('ch_suits')
    }
    params.push('expansions=' + expansions.join(','));
    params.push('playerCount=' + playerCount);
  }
  if (!hand.empty()) {
    params.push('hand=' + hand.toString());
  }
  if (discard.size() > 0) {
    params.push('discard=' + discard.toString());
  }
  if (params.length > 0) {
    history.replaceState(null, null, "index.html?" + params.join('&'));
  } else {
    history.replaceState(null, null, "index.html");
  }
}

function getHandFromQueryString() {
  var params = window.location.href.slice(window.location.href.indexOf('?') + 1).split('&');
  for (var i = 0; i < params.length; i++) {
    var param = params[i].split('=');
    if (param[0] === 'hand') {
      hand.loadFromString(decodeURIComponent(param[1]).replace(/ /g, '+'));
    }
  }
  updateHandView();
}

function getDiscardFromQueryString() {
  var params = window.location.href.slice(window.location.href.indexOf('?') + 1).split('&');
  for (var i = 0; i < params.length; i++) {
    var param = params[i].split('=');
    if (param[0] === 'discard') {
      discard.loadFromString(decodeURIComponent(param[1]));
    }
  }
}

function useCardAction(id) {
  click.play();
  actionId = id;
  hand.undoCardAction(id);
  showCards();
  if (id === BOOK_OF_CHANGES) {
    bookOfChangesSelectedCard = NONE;
    bookOfChangesSelectedSuit = undefined;
    var template = Handlebars.compile($("#suit-selection-template").html());
    var html = template({
      suits: deck.suits()
    }, {
      allowProtoMethodsByDefault: true
    });
    $('#cards').html(html);
  } else if ([SHAPESHIFTER, CH_SHAPESHIFTER, MIRAGE, CH_MIRAGE].includes(id)) {
    var duplicator = hand.getCardById(id);
    showCards(duplicator.card.relatedSuits);
  }
  updateHandView();
  $('#card-action-text-' + id).text(jQuery.i18n.prop(id + '.action'));
  $('#card-action-use-' + id).hide();
  $('#card-action-cancel-' + id).show();
}

function cancelCardAction(id) {
  click.play();
  hand.undoCardAction(id)
  actionId = NONE;
  bookOfChangesSelectedCard = NONE;
  bookOfChangesSelectedSuit = undefined;
  $('#card-action-cancel-' + id).hide();
  $('#card-action-use-' + id).show();
  showCards();
  updateHandView();
}

function performBookOfChanges() {
  if (bookOfChangesSelectedCard !== NONE && bookOfChangesSelectedSuit !== undefined) {
    magic.play();
    var bookOfChanges = hand.getCardById(BOOK_OF_CHANGES);
    bookOfChanges.actionData = [bookOfChangesSelectedCard, bookOfChangesSelectedSuit];
    showCards();
    updateHandView();
    actionId = NONE;
  }
}

function selectSuit(suit) {
  click.play();
  bookOfChangesSelectedSuit = suit;
  performBookOfChanges();
}

function switchToDiscardArea() {
  click.play();
  inputDiscardArea = true;
  updateDiscardAreaView();
  showCards(allSuits());
  $("#hand").hide();
  $("#discard").show();
}

function switchToHand() {
  click.play();
  inputDiscardArea = false;
  updateHandView();
  showCards();
  $("#discard").hide();
  $("#hand").show();
}

function showCards(suits) {
  var template = Handlebars.compile($("#cards-template").html());
  var html = template({
    suits: deck.getCardsBySuit(suits),
  }, {
    allowProtoMethodsByDefault: true
  });
  $('#cards').html(html);
}

var advisorMode = false;
var advisorDrawing = false;
var advisorTable = [];
var advisorOpponents = [];
var advisorV2Area = 'table';
var advisorDrawnCard = null;

function openAdvisor() {
  if (hand.size() < 7 + (cursedHoardSuits ? 1 : 0)) {
    alert(jQuery.i18n.prop('advisor.complete-hand'));
    return;
  }
  if (actionId !== NONE) {
    cancelCardAction(actionId);
  }
  inputDiscardArea = false;
  advisorMode = true;
  advisorDrawing = false;
  advisorDrawnCard = null;
  advisorTable = discard.cards().map(function (card) { return card.id; });
  advisorOpponents = advisorOpponents.filter(function (id) {
    return !hand.containsId(id, true) && !advisorTable.includes(id);
  });
  $('#advisor-open, #hand, #discard, #settings').hide();
  $('#advisor').show();
  showCards(deck.suits().filter(function (suit) { return suit !== 'cursed-item'; }));
  renderAdvisorV2();
}

function closeAdvisor() {
  advisorMode = false;
  advisorDrawing = false;
  $('#advisor-result').empty();
  $('#advisor').hide();
  $('#cards').show();
  $('#advisor-open, #hand').show();
  $('#discard').hide();
  if (typeof deck !== 'undefined') {
    showCards();
  }
}

function syncAdvisorTable() {
  discard = advisorDiscard(advisorTable);
  updateHandView();
}

function advisorSelectCard(id) {
  if (advisorDrawing) {
    const card = deck.getCardById(id);
    if (!card || card.cursedItem || hand.containsId(id, true) ||
        advisorTable.includes(id) || advisorOpponents.includes(id)) {
      $('#advisor-v2-error').text(jQuery.i18n.prop('advisor.invalid-draw'));
      return;
    }
    advisorDrawnCard = id;
    $('#advisor-v2-error').empty();
    renderAdvisorV2();
    return;
  }
  advisorV2SelectCard(id);
}

function selectAdvisorV2Area(area) {
  advisorDrawing = false;
  advisorDrawnCard = null;
  $('#advisor-result').empty();
  advisorV2Area = area;
  $('#advisor-v2-error').empty();
  renderAdvisorV2();
}

function advisorV2SelectCard(id) {
  const card = deck.getCardById(id);
  const selected = advisorV2Area === 'table' ? advisorTable : advisorOpponents;
  const other = advisorV2Area === 'table' ? advisorOpponents : advisorTable;
  const error = $('#advisor-v2-error').empty();
  if (!card || card.cursedItem || hand.containsId(id, true) || other.includes(id)) {
    error.text(jQuery.i18n.prop('advisor.v2-invalid'));
    return;
  }
  if (selected.includes(id)) {
    return;
  }
  if (advisorV2Area === 'table' && advisorTable.length >= 10) {
    error.text(jQuery.i18n.prop('advisor.v2-table-limit'));
    return;
  }
  selected.push(id);
  if (advisorV2Area === 'table') {
    syncAdvisorTable();
  }
  renderAdvisorV2();
}

function renderAdvisorV2Cards(container, heading, cards, remove) {
  const output = $(container).empty();
  output.append($('<strong>').text(jQuery.i18n.prop(heading) + ' (' + cards.length + '): '));
  if (!cards.length) {
    output.append($('<span>').text(jQuery.i18n.prop('advisor.empty')));
  }
  for (const id of cards) {
    output.append($('<button type="button" class="btn btn-sm btn-outline-secondary">')
      .text(jQuery.i18n.prop(id + '.name') + ' ×')
      .attr('aria-label', jQuery.i18n.prop('advisor.remove') + ' ' + jQuery.i18n.prop(id + '.name'))
      .on('click', function () {
        remove(id);
        $('#advisor-v2-error').empty();
        renderAdvisorV2();
      }));
  }
}

function renderAdvisorV2Objective(output, objective, heading, objectives, input) {
  const section = $('<div class="advisor-v2-objective">');
  section.append($('<strong>').text(jQuery.i18n.prop(heading) + ': ' + objective.score + ' ' +
    jQuery.i18n.prop('advisor.v2-points')));
  const cards = $('<div class="advisor-v2-goal-cards">');
  cards.append($('<strong>').text(jQuery.i18n.prop('advisor.v2-goal-cards')));
  const held = $('<div class="advisor-v2-cards">')
    .append($('<span class="advisor-v2-card-label">').text(jQuery.i18n.prop('advisor.v2-in-hand') +
      ' (' + objective.held.length + '/' + objective.cards.length + '): '));
  if (!objective.held.length) held.append($('<span>').text(jQuery.i18n.prop('advisor.empty')));
  for (const id of objective.held) {
    held.append($('<span class="advisor-v2-card advisor-v2-card-held">')
      .text(jQuery.i18n.prop(id + '.name')));
  }
  cards.append(held);
  const missing = $('<div class="advisor-v2-missing">');
  missing.append($('<strong>').text(jQuery.i18n.prop('advisor.v2-missing') +
    ' (' + (objective.cards.length - objective.held.length) + '):'));
  const missingGroups = [
    ['advisor.v2-drawn-pending', advisorDrawing && objective.unknown.includes(advisorDrawnCard)
      ? [advisorDrawnCard] : [], 'drawn'],
    ['advisor.v2-on-table', objective.table, 'table'],
    ['advisor.v2-with-opponents', objective.opponents, 'opponents'],
    ['advisor.v2-unknown', objective.unknown.filter(id => !advisorDrawing || id !== advisorDrawnCard), 'unknown']
  ];
  if (objective.cards.length === objective.held.length) {
    missing.append($('<span>').text(' ' + jQuery.i18n.prop('advisor.empty')));
  }
  for (const group of missingGroups) {
    if (!group[1].length) continue;
    const row = $('<div class="advisor-v2-cards">')
      .append($('<span class="advisor-v2-card-label">').text(jQuery.i18n.prop(group[0]) + ': '));
    for (const id of group[1]) {
      row.append($('<span class="advisor-v2-card">')
        .addClass('advisor-v2-card-' + group[2])
        .text(jQuery.i18n.prop(id + '.name')));
    }
    missing.append(row);
  }
  cards.append(missing);
  section.append(cards);
  const items = hand.faceDownCursedItems();
  if (items.length) {
    const row = $('<div class="advisor-v2-cards">')
      .append($('<span class="advisor-v2-card-label">').text(jQuery.i18n.prop('advisor.v2-items') + ': '));
    for (const item of items) {
      row.append($('<span class="advisor-v2-card advisor-v2-card-held">')
        .text(jQuery.i18n.prop(item.id + '.name')));
    }
    section.append(row);
  }
  if (objective.recovery) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-necromancer')));
  } else if (objective.endgameExtra) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-endgame-extra')));
  }
  const actions = {};
  const actionString = objective.code.split('+')[1];
  if (actionString) {
    for (const action of actionString.split(',')) {
      const parts = action.split(':');
      actions[parts[0]] = parts.slice(1);
    }
  }
  renderAdvisorActions(section, actions, 'advisor.v2-actions', false);
  const recommendation = advisorDrawing ? null : advisorV2Recommend(objective, objectives, input);
  if (recommendation) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.take') + ': ' +
      jQuery.i18n.prop(recommendation.incoming + '.name') + ' | ' +
      jQuery.i18n.prop('advisor.discard') + ': ' + jQuery.i18n.prop(recommendation.outgoing + '.name')));
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-exchange-score') + ': ' + recommendation.score));
    section.append($('<button type="button" class="btn btn-sm btn-success">')
      .text(jQuery.i18n.prop('advisor.v2-apply-exchange'))
      .on('click', function () { applyAdvisorV2Recommendation(recommendation, false); }));
  } else if (!advisorDrawing && input.table.length < 10 && input.playableHand) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-no-exchange')));
  }
  output.append(section);
}

function advisorV2ExchangeHand(incoming, outgoing) {
  const cards = hand.cards().filter(card => card.id !== outgoing);
  const ids = cards.map(card => card.id);
  if (incoming !== outgoing) ids.push(incoming);
  const nextHand = advisorHand(ids,
    hand.faceDownCursedItems().map(card => card.id));
  for (const card of cards) {
    if (card.actionData !== undefined) {
      nextHand.getCardById(card.id).actionData = card.actionData.slice();
    }
  }
  return nextHand;
}

function advisorV2PlayingLimit() {
  return 7 + (cursedHoardSuits ? 1 : 0) +
    (hand.faceDownCursedItems().some(card => card.extraCard) ? 1 : 0);
}

function applyAdvisorV2Recommendation(recommendation, drawn) {
  if (advisorTable.length >= 10 || drawn !== advisorDrawing ||
      hand.size() !== advisorV2PlayingLimit() ||
      (drawn ? advisorDrawnCard !== recommendation.incoming || advisorTable.includes(recommendation.incoming) ||
        advisorOpponents.includes(recommendation.incoming) : !advisorTable.includes(recommendation.incoming)) ||
      (recommendation.outgoing !== recommendation.incoming && !hand.containsId(recommendation.outgoing, true)) ||
      hand.containsId(recommendation.incoming, true)) {
    $('#advisor-v2-error').text(jQuery.i18n.prop('advisor.v2-stale'));
    return;
  }
  const candidate = advisorV2ExchangeHand(recommendation.incoming, recommendation.outgoing);
  if (!advisorValidHand(candidate) || candidate.size() !== advisorV2PlayingLimit()) {
    $('#advisor-v2-error').text(jQuery.i18n.prop('advisor.v2-stale'));
    return;
  }
  hand = candidate;
  advisorTable = advisorTable.filter(id => id !== recommendation.incoming);
  advisorTable.push(recommendation.outgoing);
  syncAdvisorTable();
  closeAdvisor();
  updateHandView();
}

function advisorV2ActiveCatalog() {
  if (!cursedHoardItems && !cursedHoardSuits) return advisorV2Catalog;
  const items = hand.faceDownCursedItems().map(card => card.id);
  const extraItem = items.some(id => deck.getCardById(id).extraCard);
  const catalog = cursedHoardSuits
    ? extraItem ? advisorExpansionExtraItemCatalog : advisorExpansionCatalog
    : extraItem ? advisorExtraItemCatalog : advisorV2Catalog;
  const result = [];
  for (const entry of catalog) {
    const parts = entry[1].split('+');
    const ids = parts[0].split(',');
    const candidate = advisorHand(ids, items);
    if (!advisorValidHand(candidate) || candidate.size() < advisorV2PlayingLimit()) continue;
    if (parts[1]) {
      for (const action of parts[1].split(',')) {
        const values = action.split(':');
        candidate.getCardById(values[0]).actionData = values.slice(1);
      }
    }
    const table = advisorDiscard(advisorTable.filter(id => !ids.includes(id)));
    const score = candidate.score(table);
    if (score < 250) continue;
    const needsExtra = candidate.size() > advisorV2PlayingLimit();
    result.push([score, entry[1], needsExtra ? entry[2] : null, needsExtra && !entry[2]]);
  }
  return result;
}

function renderAdvisorV2() {
  $('#advisor-v2-instructions').text(jQuery.i18n.prop(advisorDrawing ? 'advisor.choose-drawn' :
    advisorV2Area === 'table' ? 'advisor.v2-choose-table' : 'advisor.v2-choose-opponents'));
  $('#advisor-v2-select-table').toggleClass('btn-primary', advisorV2Area === 'table')
    .toggleClass('btn-outline-primary', advisorV2Area !== 'table');
  $('#advisor-v2-select-opponents').toggleClass('btn-primary', advisorV2Area === 'opponents')
    .toggleClass('btn-outline-primary', advisorV2Area !== 'opponents');
  renderAdvisorV2Cards('#advisor-v2-table', 'advisor.table', advisorTable, function (id) {
    advisorTable = advisorTable.filter(cardId => cardId !== id);
    syncAdvisorTable();
  });
  renderAdvisorV2Cards('#advisor-v2-opponents', 'advisor.v2-opponents', advisorOpponents, function (id) {
    advisorOpponents = advisorOpponents.filter(cardId => cardId !== id);
  });
  const output = $('#advisor-v2-results').empty();
  if (advisorTable.length >= 10) {
    output.append($('<p class="alert alert-warning">').text(jQuery.i18n.prop('advisor.v2-game-over')));
  }
  const scores = new Map();
  const input = {
    hand: hand.cards().map(card => card.id),
    table: advisorTable,
    opponents: advisorOpponents,
    playableHand: hand.size() === advisorV2PlayingLimit(),
    canExchange: function (incoming, outgoing) {
      const candidate = advisorV2ExchangeHand(incoming, outgoing);
      return advisorValidHand(candidate) && candidate.size() === advisorV2PlayingLimit();
    },
    scoreExchange: function (incoming, outgoing) {
      const key = incoming + ',' + outgoing;
      if (!scores.has(key)) {
        const table = advisorTable.filter(id => id !== incoming).concat(outgoing);
        scores.set(key, advisorV2ExchangeHand(incoming, outgoing).score(advisorDiscard(table)));
      }
      return scores.get(key);
    }
  };
  if (!input.playableHand) {
    output.append($('<p class="alert alert-warning">').text(jQuery.i18n.prop('advisor.v2-hand-limit')));
  }
  const groups = advisorV2Rank(advisorV2ActiveCatalog(), input);
  const objectives = groups.flatMap(group => group.alternative
    ? [group.primary, group.alternative] : [group.primary]);
  if (!groups.length) {
    output.append($('<p>').text(jQuery.i18n.prop('advisor.v2-no-objectives')));
  }
  groups.forEach(function (group, index) {
    const container = $('<div class="advisor-v2-group">');
    container.append($('<h5>').text(jQuery.i18n.prop('advisor.v2-objective') + ' ' + (index + 1)));
    renderAdvisorV2Objective(container, group.primary, 'advisor.v2-target', objectives, input);
    if (group.alternative) {
      renderAdvisorV2Objective(container, group.alternative, 'advisor.v2-alternative', objectives, input);
    }
    output.append(container);
  });
  $('#advisor-draw').prop('disabled', advisorTable.length >= 10 || !input.playableHand)
    .toggle(!advisorDrawing);
  $('#advisor-edit').toggle(advisorDrawing);
  const drawOutput = $('#advisor-result').empty();
  if (advisorDrawing && advisorDrawnCard) {
    const recommendation = advisorV2RecommendDraw(advisorDrawnCard, objectives, input);
    if (recommendation) {
      drawOutput.append($('<p>').text(jQuery.i18n.prop('advisor.v2-drawn') + ': ' +
        jQuery.i18n.prop(advisorDrawnCard + '.name') + ' | ' + jQuery.i18n.prop('advisor.discard') + ': ' +
        jQuery.i18n.prop(recommendation.outgoing + '.name') + ' | ' +
        jQuery.i18n.prop('advisor.v2-exchange-score') + ': ' + recommendation.score));
      drawOutput.append($('<button type="button" class="btn btn-sm btn-success">')
        .text(jQuery.i18n.prop('advisor.v2-apply-exchange'))
        .on('click', function () { applyAdvisorV2Recommendation(recommendation, true); }));
    } else {
      drawOutput.text(jQuery.i18n.prop('advisor.v2-no-exchange'));
    }
  } else if (!advisorDrawing && advisorTable.length < 10 && input.playableHand &&
      !objectives.some(objective => advisorV2Recommend(objective, objectives, input))) {
    drawOutput.text(jQuery.i18n.prop('advisor.v2-consider-draw'));
  }
}

function selectDrawnCard() {
  advisorDrawing = true;
  advisorDrawnCard = null;
  $('#advisor-result').empty();
  renderAdvisorV2();
}

function selectTableCards() {
  advisorDrawing = false;
  advisorDrawnCard = null;
  $('#advisor-result').empty();
  renderAdvisorV2();
}

function renderAdvisorActions(output, actions, heading, hasBook) {
  if (Object.keys(actions).length || hasBook) {
    output.append($('<strong>').text(jQuery.i18n.prop(heading) + ':'));
    const list = $('<ul>');
    for (const id of Object.keys(actions)) {
      const action = actions[id];
      const description = id === BOOK_OF_CHANGES
        ? jQuery.i18n.prop(id + '.name') + ': ' + jQuery.i18n.prop('advisor.transform') + ' ' +
          jQuery.i18n.prop(action[0] + '.name') + ' ' + jQuery.i18n.prop('advisor.into') + ' ' +
          jQuery.i18n.prop('suit.' + action[1])
        : jQuery.i18n.prop(id + '.name') + ' → ' + jQuery.i18n.prop(action[0] + '.name');
      list.append($('<li>').text(description));
    }
    if (hasBook && !actions[BOOK_OF_CHANGES]) {
      list.append($('<li>').text(jQuery.i18n.prop('advisor.book-not-needed')));
    }
    output.append(list);
  }
}
