// The lesson catalogue, easiest first (the same order the human solver tries techniques).
// Plain data only: the game menu imports this, so no React or CSS here.
// Each lesson lives at #/learn/<slug>; its content is built in build.js.
export const LESSONS = [
  { slug: 'full-house', title: 'Full House', blurb: 'One gap left, one digit missing.', level: 'Beginner' },
  { slug: 'hidden-single', title: 'Hidden Single in a Box', blurb: 'The only place a digit can go in a box.', level: 'Beginner' },
  { slug: 'hidden-single-line', title: 'Hidden Single in a Line', blurb: 'The same hunt, along a row or column.', level: 'Beginner' },
  { slug: 'naked-single', title: 'Naked Single', blurb: 'A cell with only one digit left.', level: 'Beginner' },
  { slug: 'pointing', title: 'Pointing Pair', blurb: 'A box points a digit along a line.', level: 'Intermediate' },
  { slug: 'claiming', title: 'Claiming Pair', blurb: 'A line claims a digit for one box.', level: 'Intermediate' },
  { slug: 'naked-pair', title: 'Naked Pair', blurb: 'Two cells that share the same two digits.', level: 'Intermediate' },
  { slug: 'x-wing', title: 'X-Wing', blurb: 'Two lines, one digit, four corners.', level: 'Intermediate' },
  { slug: 'hidden-pair', title: 'Hidden Pair', blurb: 'Two digits with only two homes.', level: 'Intermediate' },
  { slug: 'naked-triple', title: 'Naked Triple', blurb: 'Three cells, three digits between them.', level: 'Intermediate' },
  { slug: 'swordfish', title: 'Swordfish', blurb: 'The X-Wing idea with three lines.', level: 'Advanced' },
  { slug: 'skyscraper', title: 'Skyscraper', blurb: 'Two parallel links and a shared base.', level: 'Advanced' },
  { slug: 'two-string-kite', title: 'Two-String Kite', blurb: 'A row link and a column link, tied in a box.', level: 'Advanced' },
  { slug: 'xy-wing', title: 'XY-Wing', blurb: 'A pivot, two pincers, three digits.', level: 'Advanced' },
];
