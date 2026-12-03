// slug -> lesson content. Every lesson in lessons.js needs an entry here.
import { fullHouse, hiddenSingleBoxLesson, hiddenSingleLineLesson, nakedSingle } from './singles.js';
import { claimingLesson, pointingLesson } from './locked.js';
import { hiddenPairLesson, nakedPairLesson, nakedTripleLesson } from './subsets.js';
import { swordfishLesson, xWingLesson } from './fish.js';
import { kiteLesson, skyscraperLesson, xyWingLesson } from './chains.js';

export const BUILDERS = {
  'full-house': fullHouse,
  'hidden-single': hiddenSingleBoxLesson,
  'hidden-single-line': hiddenSingleLineLesson,
  'naked-single': nakedSingle,
  pointing: pointingLesson,
  claiming: claimingLesson,
  'naked-pair': nakedPairLesson,
  'x-wing': xWingLesson,
  'hidden-pair': hiddenPairLesson,
  'naked-triple': nakedTripleLesson,
  swordfish: swordfishLesson,
  skyscraper: skyscraperLesson,
  'two-string-kite': kiteLesson,
  'xy-wing': xyWingLesson,
};
