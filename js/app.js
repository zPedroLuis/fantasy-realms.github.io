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
      $('#advisor-v2').change(function () {
        updateAdvisorVersion();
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
  $('#advisor-analyze').text(jQuery.i18n.prop('advisor.analyze'));
  $('#advisor-draw').text(jQuery.i18n.prop('advisor.draw'));
  $('#advisor-edit').text(jQuery.i18n.prop('advisor.edit'));
  $('#advisor-close').text(jQuery.i18n.prop('advisor.close'));
  $('#advisor-v2-label').text(jQuery.i18n.prop('advisor.v2'));
  $('#advisor-v2-intro').text(jQuery.i18n.prop('advisor.v2-intro'));
  $('#advisor-v2-unsupported').text(jQuery.i18n.prop('advisor.v2-unsupported'));
  $('#advisor-v2-select-table').text(jQuery.i18n.prop('advisor.v2-select-table'));
  $('#advisor-v2-select-opponents').text(jQuery.i18n.prop('advisor.v2-select-opponents'));
  if (advisorMode && $('#advisor-v2').prop('checked')) {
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
var advisorWorker = null;
var advisorResult = null;
var advisorOpponents = [];
var advisorV2Area = 'table';

function stopAdvisorWorker() {
  if (advisorWorker) {
    advisorWorker.terminate();
    advisorWorker = null;
  }
}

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
  advisorTable = discard.cards().map(function (card) { return card.id; });
  advisorOpponents = advisorOpponents.filter(function (id) {
    return !hand.containsId(id, true) && !advisorTable.includes(id);
  });
  advisorResult = null;
  $('#advisor-open, #hand, #discard, #settings').hide();
  $('#advisor').show();
  showCards(deck.suits().filter(function (suit) { return suit !== 'cursed-item'; }));
  renderAdvisor();
  updateAdvisorVersion();
}

function updateAdvisorVersion() {
  const enabled = $('#advisor-v2').prop('checked');
  stopAdvisorWorker();
  advisorResult = null;
  $('#advisor-result').empty();
  advisorDrawing = false;
  $('#advisor-v1').toggle(!enabled);
  $('#advisor-v2-panel').toggle(enabled);
  $('#cards').toggle(!enabled || (!cursedHoardItems && !cursedHoardSuits));
  if (enabled) {
    renderAdvisorV2();
  } else {
    renderAdvisor();
  }
}

function closeAdvisor() {
  stopAdvisorWorker();
  advisorMode = false;
  advisorDrawing = false;
  advisorResult = null;
  $('#advisor-result').empty();
  $('#advisor').hide();
  $('#cards').show();
  $('#advisor-open, #hand').show();
  $('#discard').hide();
  if (typeof deck !== 'undefined') {
    showCards();
  }
}

function renderAdvisor() {
  $('#advisor-instructions').text(jQuery.i18n.prop(advisorDrawing ? 'advisor.choose-drawn' : 'advisor.choose-table'));
  const table = $('#advisor-table').empty();
  table.append($('<strong>').text(jQuery.i18n.prop('advisor.table') + ' (' + advisorTable.length + '): '));
  if (advisorTable.length === 0) {
    table.append($('<span>').text(jQuery.i18n.prop('advisor.empty')));
  }
  for (const id of advisorTable) {
    const button = $('<button type="button" class="btn btn-sm btn-outline-secondary">')
      .text(jQuery.i18n.prop(id + '.name') + ' ×')
      .attr('aria-label', jQuery.i18n.prop('advisor.remove') + ' ' + jQuery.i18n.prop(id + '.name'));
    button.on('click', function () {
      stopAdvisorWorker();
      advisorTable = advisorTable.filter(function (cardId) { return cardId !== id; });
      syncAdvisorTable();
      advisorResult = null;
      $('#advisor-result').empty();
      renderAdvisor();
    });
    table.append(button);
  }
  $('#advisor-analyze').prop('disabled', advisorDrawing);
  $('#advisor-draw').prop('disabled', advisorDrawing);
  $('#advisor-edit').toggle(advisorDrawing);
}

function syncAdvisorTable() {
  discard = advisorDiscard(advisorTable);
  updateHandView();
}

function advisorSelectCard(id) {
  if ($('#advisor-v2').prop('checked')) {
    advisorV2SelectCard(id);
    return;
  }
  const card = deck.getCardById(id);
  if (!card || card.cursedItem || hand.containsId(id, true)) {
    $('#advisor-result').text(jQuery.i18n.prop('advisor.invalid-card'));
    return;
  }
  if (advisorDrawing) {
    if (advisorTable.includes(id)) {
      $('#advisor-result').text(jQuery.i18n.prop('advisor.invalid-draw'));
      return;
    }
    runAdvisor([id], true);
  } else if (!advisorTable.includes(id)) {
    stopAdvisorWorker();
    advisorTable.push(id);
    advisorOpponents = advisorOpponents.filter(function (cardId) { return cardId !== id; });
    syncAdvisorTable();
    advisorResult = null;
    $('#advisor-result').empty();
    renderAdvisor();
  }
}

function selectAdvisorV2Area(area) {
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
  for (const group of [
    ['advisor.v2-in-hand', objective.held],
    ['advisor.v2-on-table', objective.table],
    ['advisor.v2-with-opponents', objective.opponents],
    ['advisor.v2-unknown', objective.unknown]
  ]) {
    const names = group[1].map(id => jQuery.i18n.prop(id + '.name')).join(', ');
    section.append($('<div>').text(jQuery.i18n.prop(group[0]) + ': ' +
      (names || jQuery.i18n.prop('advisor.empty'))));
  }
  if (objective.recovery) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-necromancer')));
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
  const recommendation = advisorV2Recommend(objective, objectives, input);
  if (recommendation) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.take') + ': ' +
      jQuery.i18n.prop(recommendation.incoming + '.name') + ' | ' +
      jQuery.i18n.prop('advisor.discard') + ': ' + jQuery.i18n.prop(recommendation.outgoing + '.name')));
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-exchange-score') + ': ' + recommendation.score));
    section.append($('<button type="button" class="btn btn-sm btn-success">')
      .text(jQuery.i18n.prop('advisor.apply'))
      .on('click', function () { applyAdvisorV2Recommendation(recommendation); }));
  } else if (input.table.length < 10 && input.hand.length === 7) {
    section.append($('<div>').text(jQuery.i18n.prop('advisor.v2-no-exchange')));
  }
  output.append(section);
}

function advisorV2ExchangeHand(incoming, outgoing) {
  const cards = hand.cards().filter(card => card.id !== outgoing);
  const nextHand = advisorHand(cards.map(card => card.id).concat(incoming),
    hand.faceDownCursedItems().map(card => card.id));
  for (const card of cards) {
    if (card.actionData !== undefined) {
      nextHand.getCardById(card.id).actionData = card.actionData.slice();
    }
  }
  return nextHand;
}

function applyAdvisorV2Recommendation(recommendation) {
  if (advisorTable.length >= 10 || hand.size() !== 7 ||
      !advisorTable.includes(recommendation.incoming) ||
      !hand.containsId(recommendation.outgoing, true) ||
      hand.containsId(recommendation.incoming, true)) {
    $('#advisor-v2-error').text(jQuery.i18n.prop('advisor.v2-stale'));
    return;
  }
  hand = advisorV2ExchangeHand(recommendation.incoming, recommendation.outgoing);
  advisorTable = advisorTable.filter(id => id !== recommendation.incoming);
  advisorTable.push(recommendation.outgoing);
  syncAdvisorTable();
  closeAdvisor();
  updateHandView();
}

function renderAdvisorV2() {
  const unsupported = cursedHoardItems || cursedHoardSuits;
  $('#advisor-v2-unsupported').toggle(unsupported);
  $('#advisor-v2-content').toggle(!unsupported);
  if (unsupported) {
    return;
  }
  $('#advisor-v2-instructions').text(jQuery.i18n.prop(advisorV2Area === 'table'
    ? 'advisor.v2-choose-table' : 'advisor.v2-choose-opponents'));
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
    scoreExchange: function (incoming, outgoing) {
      const key = incoming + ',' + outgoing;
      if (!scores.has(key)) {
        const table = advisorTable.filter(id => id !== incoming).concat(outgoing);
        scores.set(key, advisorV2ExchangeHand(incoming, outgoing).score(advisorDiscard(table)));
      }
      return scores.get(key);
    }
  };
  if (input.hand.length !== 7) {
    output.append($('<p class="alert alert-warning">').text(jQuery.i18n.prop('advisor.v2-hand-limit')));
  }
  const groups = advisorV2Rank(advisorV2Catalog, input);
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
}

function analyzeTable() {
  runAdvisor(advisorTable.slice(), false);
}

function selectDrawnCard() {
  stopAdvisorWorker();
  advisorDrawing = true;
  advisorResult = null;
  $('#advisor-result').empty();
  renderAdvisor();
}

function selectTableCards() {
  stopAdvisorWorker();
  advisorDrawing = false;
  advisorResult = null;
  $('#advisor-result').empty();
  renderAdvisor();
}

function runAdvisor(candidates, drawn) {
  stopAdvisorWorker();
  advisorResult = null;
  $('#advisor-result').text(jQuery.i18n.prop('advisor.calculating'));
  if (typeof Worker === 'undefined') {
    $('#advisor-result').text(jQuery.i18n.prop('advisor.error'));
    return;
  }
  advisorWorker = new Worker('js/advisor-worker.js');
  advisorWorker.onmessage = function (event) {
    stopAdvisorWorker();
    showAdvisorResult(event.data, drawn);
  };
  advisorWorker.onerror = function () {
    stopAdvisorWorker();
    $('#advisor-result').text(jQuery.i18n.prop('advisor.error'));
  };
  advisorWorker.postMessage({
    hand: hand.cards().map(function (card) { return card.id; }),
    items: hand.faceDownCursedItems().map(function (card) { return card.id; }),
    table: advisorTable.slice(),
    candidates: candidates,
    drawn: drawn,
    cursedHoardSuits: cursedHoardSuits,
    cursedHoardItems: cursedHoardItems,
    playerCount: playerCount
  });
}

function showAdvisorResult(result, drawn) {
  const output = $('#advisor-result').empty();
  output.append($('<p>').text(jQuery.i18n.prop('advisor.current') + ': ' + hand.score(discard) +
    ' | ' + jQuery.i18n.prop('advisor.optimized') + ': ' + result.baseline.score));
  renderAdvisorActions(output, result.baseline.actions, 'advisor.current-actions',
    hand.containsId(BOOK_OF_CHANGES, true));
  renderAdvisorProjection(output, result.baseline, 'advisor.current-projection',
    hand.containsId(BOOK_OF_CHANGES, true));
  if (!result.best || (!drawn && !advisorBetterOutcome(result.best, result.baseline))) {
    output.append($('<p>').text(jQuery.i18n.prop('advisor.risk-draw')));
    return;
  }
  advisorResult = result.best;
  const best = result.best;
  const incomingName = jQuery.i18n.prop(best.incoming + '.name');
  const outgoingName = jQuery.i18n.prop(best.outgoing + '.name');
  if (best.incoming === best.outgoing) {
    output.append($('<p>').text(jQuery.i18n.prop('advisor.discard-drawn') + ': ' + outgoingName));
  } else {
    output.append($('<p>').text(jQuery.i18n.prop(drawn ? 'advisor.keep' : 'advisor.take') + ': ' + incomingName +
      ' | ' + jQuery.i18n.prop('advisor.discard') + ': ' + outgoingName));
  }
  const difference = best.score - result.baseline.score;
  output.append($('<p>').text(jQuery.i18n.prop('advisor.score') + ': ' + best.score +
    ' (' + (difference > 0 ? '+' : '') + difference + ')'));
  const hasBook = best.outgoing !== BOOK_OF_CHANGES &&
    (best.incoming === BOOK_OF_CHANGES || hand.containsId(BOOK_OF_CHANGES, true));
  renderAdvisorActions(output, best.actions, 'advisor.result-actions', hasBook);
  if (result.baseline.recovery || best.recovery) {
    renderAdvisorProjection(output, best, 'advisor.result-projection', hasBook,
      advisorOutcomeScore(result.baseline));
  }
  output.append($('<button type="button" class="btn btn-sm btn-success">')
    .text(jQuery.i18n.prop('advisor.apply')).on('click', applyAdvisorResult));
}

function renderAdvisorProjection(output, result, heading, hasBook, comparison) {
  if (!result.recovery && comparison === undefined) {
    return;
  }
  const score = advisorOutcomeScore(result);
  let description = jQuery.i18n.prop(heading) + ': ' + score;
  if (comparison !== undefined) {
    const difference = score - comparison;
    description += ' (' + (difference > 0 ? '+' : '') + difference + ')';
  }
  output.append($('<p>').text(description));
  if (result.recovery) {
    output.append($('<p>').text(jQuery.i18n.prop('advisor.recover') + ': ' +
      jQuery.i18n.prop(result.recovery.card + '.name') + '. ' + jQuery.i18n.prop('advisor.recovery-warning')));
    renderAdvisorActions(output, result.recovery.actions, 'advisor.projection-actions', hasBook);
  }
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

function applyAdvisorResult() {
  if (!advisorResult) {
    return;
  }
  const best = advisorResult;
  const cards = hand.cards().map(function (card) { return card.id; })
    .filter(function (id) { return id !== best.outgoing; });
  if (best.incoming !== best.outgoing) {
    cards.push(best.incoming);
  }
  const items = hand.faceDownCursedItems().map(function (card) { return card.id; });
  hand = advisorHand(cards, items);
  for (const id of Object.keys(best.actions)) {
    hand.getCardById(id).actionData = best.actions[id].slice();
  }
  advisorTable = advisorTable.filter(function (id) { return id !== best.incoming; });
  advisorTable.push(best.outgoing);
  discard = advisorDiscard(advisorTable);
  closeAdvisor();
  updateHandView();
}
