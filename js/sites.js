/* Every site a to-do item can send a kid to: the class portal's own card name, link and picture, so an item looks like the
   card the kids already know (Marcos 12/4: "they need clues to hit them over the head"). The dashboard sends the site's key. */
(function () {
  'use strict';
  var PIC = 'https://mroteacher.com/class-portal/images/', WEB = 'https://mroteacher.com/';
  function site(name, path, pic, icon) { return { name: name, url: WEB + path, pic: PIC + pic, icon: icon }; }
  var SITES = {
    'math-fact-review':           site('Math Fact Review', 'math-fact-review/', 'math-fact-review-all.webp', '🧮'),
    'multi-digit-multiplication': site('Multi-Digit Multiplication', 'multi-digit-multiplication/', 'multi-digit-multiplication-2026.webp?v=1', '✖️'),
    'multi-digit-division':       site('Multi-Digit Division', 'multi-digit-division/', 'multi-digit-division-2026.webp?v=1', '➗'),   // 12/9: 📌 division assignments
    'gk-hub':                     site("Mr. O's General Knowledge Hub", 'Mr.Os-general-knowledge-hub/', 'Mr.Os-general-knowledge-hub.webp', '🌟'),
    'vocab-practice':             site('Wonders Vocabulary Practice', 'vocab-practice/', 'vocab-practice-2026.webp?v=4', '📖'),
    'the-lab':                    site('The Lab', 'the-lab/', 'the-lab-2026.webp', '🧪'),
    'qps-literacy-hub':           site('QPS Literacy Hub', 'qps-literacy-hub/', 'qps-literacy-hub-stops-2026.webp', '📖'),
    'sbac-inferences-info':       site('SBAC Practice: Inferences (Informational)', 'sbac-inferences-info-fiab-review/', 'sbac-inferences-info-fiab-review-2026.webp?v=1', '📖'),
    'sbac-read-informational':    site('SBAC Practice: Read Informational Texts', 'sbac-read-informational-iab-review/', 'sbac-read-informational-iab-review-2026.webp', '📖'),
    'sbac-listening':             site('SBAC Practice: Listening', 'sbac-listening-fiab-review/', 'sbac-listening-fiab-review-2026.webp?v=2', '🎧'),
    'animal-adaptations':         site('Animal Adaptations - Review and Test', 'class-portal/animal-adaptations/', 'animal-adaptations-2026.webp?v=1', '📖'),
    'sbac-base-ten':              site('SBAC Practice: Base Ten', 'sbac-base-ten-iab-review/', 'sbac-base-ten-iab-review-2026.webp?v=2', '🔢'),
    'math-module-8':              site('Math Module 8 Review and Test', 'math-module-8/', 'math-module-8-2026.webp?v=1', '🔢'),
    'math-module-5':              site('Math Module 5 Review and Test', 'math-module-5/', 'math-module-5-2026.webp?v=1', '🔢'),
    'math-module-4':              site('Math Module 4 Review and Test', 'math-module-4/', 'math-module-4-2026b.webp?v=1', '🔢'),
    'math-module-3':              site('Math Module 3 Review and Test', 'math-module-3/', 'math-module-3-2026.webp?v=3', '🔢'),
    'the-ant-and-the-grasshopper': site('The Ant and the Grasshopper - Review and Test', 'class-portal/the-ant-and-the-grasshopper/', 'the-ant-and-the-grasshopper-2026.webp?v=1', '📖'),   // 12/23
    'dollars-and-sense':          site('Dollars and Sense - Review and Test', 'class-portal/dollars-and-sense/', 'dollars-and-sense-2026.webp', '📖'),
    'parts-of-speech-hq':         site('Parts of Speech HQ', 'parts-of-speech-hq/', 'parts-of-speech-hq-2026.webp', '📖'),
    'after-the-qps':              site('After the QPS', 'after-the-qps/', 'after-the-qps-bright2-2026.webp', '📖'),
    'inference-practice':         site('Inference Practice', 'inference-practice/', 'inference-practice-2026.webp?v=2', '📖'),
    'find-the-proof':             site('Find The Proof: Looking for Supporting Details and Evidence', 'find-the-proof/', 'find-the-proof-2026.webp', '📖'),
    'main-idea-and-supporting-details': site('Main Idea and Supporting Details', 'main-idea-and-supporting-details/', 'main-idea-and-supporting-details-2026.webp', '📖'),   // 12/10
    'the-talent-show':            site('The Talent Show - Review and Test', 'class-portal/the-talent-show/', 'talent-show-2026.webp', '📖'),
    'sbac-read-literary':         site('SBAC Practice: Read Literary Texts', 'sbac-read-literary-iab-review/', 'sbac-read-literary-2026.webp', '📖'),
    'rad-practice':               site('R.A.D. Practice', 'rad-practice/', 'rad-practice-2026.webp', '📖'),
    'science-energy-and-motion':  site('Science: Energy and Motion', 'science-energy-and-motion/', 'science-energy-and-motion-2026.webp', '🔬'),
    'math-module-2':              site('Math Module 2 Review and Test', 'math-module-2/', 'math-module-2-2026.webp', '🔢'),
    'science-starting-and-stopping': site('Science: Starting and Stopping', 'science-starting-and-stopping/', 'science-starting-stopping.webp?v=2', '🔬'),
    'a-world-of-change':          site('A World of Change - Review and Test', 'class-portal/a-world-of-change/', 'a-world-of-change-cover-2026.webp', '📖'),
    'rounding-numberline':        site('Rounding Review and Quiz - Numberline Edition', 'math-rounding-quiz-2/', 'math-rounding-quiz-2.webp?v=nl', '🔢'),
    'rounding-mechanics':         site('Rounding Review and Quiz - Mechanics Edition', 'math-rounding-quiz/', 'math-rounding-quiz.webp?v=mech2', '🔢'),
    'math-module-1':              site('Math Module 1 Review and Test', 'class-portal/math-module-1/', 'math-module-1-2026.webp', '🔢'),
    'sbac-inferences-lit':        site('SBAC Practice: Inferences', 'sbac-inferences-lit-fiab-review/', 'sbac-inferences-lit-fiab-review.webp', '📖'),
    'sbac-place-value':           site('SBAC Practice: Place Value', 'sbac-place-value-fiab-review/', 'sbac-place-value-fiab-review.webp', '🔢'),
    'rad-online-quiz-1':          site('R.A.D. Online Quiz 1', 'rad-online-quiz-1/', 'rad-online-quiz-1.webp', '📖'),
    // 🏟️ 12/9: the IXL Arena (the dashboard sends it from the IXL Finish List). The portal's own IXL card: its picture and sign-in link.
    'ixl-arena':                  { name: 'IXL Arena', url: 'https://www.ixl.com/signin', pic: PIC + 'ixl.webp', icon: '🏟️' },
    // 📌 12/23 (Marcos: "let's add an IXL From-Your-Teachers lessons"): the lessons he picked for that student, on IXL's own "From your
    // teacher" tab. Home or school: never gray.
    'ixl-teacher':                { name: 'IXL: From Your Teacher', url: 'https://www.ixl.com/signin', pic: PIC + 'ixl.webp', icon: '📌' },
    // 📗 12/23 (Marcos: "let's add a lexia card and mention getting 20 units for the week"): students get to Lexia through ClassLink
    'lexia':                      { name: 'Lexia', url: 'https://launchpad.classlink.com/bridgeport', pic: 'images/lexia.svg?v=1', icon: '📗' }
  };
  /* 12/23: a site the dashboard did not know yet is sent as 'portal:<game>' ("Another site"). These were sent that way before they had a
     name here: a list, or Mr. O's saved order, that still holds the old key means the site. */
  var OLD_KEYS = [[/^portal:ag-/, 'the-ant-and-the-grasshopper'], [/^portal:lab-/, 'the-lab'], [/^portal:qps-/, 'qps-literacy-hub'],
    [/^portal:ixl-teacher$/, 'ixl-teacher']];   // 12/23: a dashboard page opened before the IXL card was added sent it, and saved it first in the order, this way
  function siteKey(k) {
    for (var i = 0; i < OLD_KEYS.length; i++) if (OLD_KEYS[i][0].test(k)) return OLD_KEYS[i][1];
    return k;
  }
  window.MP = window.MP || {};
  window.MP.sites = SITES;
  window.MP.siteKey = siteKey;
})();
