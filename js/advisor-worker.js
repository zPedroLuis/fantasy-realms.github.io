importScripts('deck.js', 'discard.js', 'hand.js', 'advisor.js');

var cursedHoardSuits = false;
var playerCount = 4;

self.onmessage = function (event) {
  const input = event.data;
  cursedHoardSuits = input.cursedHoardSuits;
  playerCount = input.playerCount;
  if (cursedHoardSuits) {
    deck.enableCursedHoardSuits();
  }
  if (input.cursedHoardItems) {
    deck.enableCursedHoardItems();
  }
  self.postMessage(advisorRecommend(input));
};
