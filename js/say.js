/* What the voice is handed for a line on the screen, before js/speech.js's spoken() (Mr. O → Mister O, × → times):
   every emoji out (the voice would name them), and fact sets said the way Math Fact Review says them
   ("6s" → "number 6", "Mixed 2-4" → "Mixed 2 to 4", "(1-6)" → "(1 to 6)"). The screen keeps its own words.
   Pure, so tools/ava_lines.js makes the Ava recordings from exactly these words. */
(function () {
  'use strict';
  function toSay(text) {
    return String(text)
      .replace(/[\p{Extended_Pictographic}️‍⬜]/gu, ' ')
      .replace(/\b(\d+)s\b/g, 'number $1')
      .replace(/\b(\d+)-(\d+)\b/g, '$1 to $2')
      .replace(/\bCLOZE\b/g, 'Cloze')   // Ava spells a word in capitals letter by letter (11/30)
      .replace(/\s+/g, ' ').trim();
  }
  var api = { toSay: toSay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.say = api; }
})();
