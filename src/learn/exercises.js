// One "Your turn" exercise per lesson: a real position, different from the lesson's own, where the
// technique is the solver's next move. Puzzles picked by scripts/find-exercises.mjs.
//   technique  the solver id the exercise is about
//   place      true: place a digit (Auto candidates off); false: strike candidates (Auto candidates on)
//   puzzle     the puzzle; the position is replayed from it (see practice.js)
export const EXERCISES = {
  'full-house': { technique: 'full-house', place: true, puzzle: '001004500000536000000080200600040000050820007302007000400070000100000085003000060' },
  'hidden-single': { technique: 'hidden-single-box', place: true, puzzle: '007000030000005700521003000300009008400001300090050040000904000000000062950700000' },
  'hidden-single-line': { technique: 'hidden-single-line', place: true, puzzle: '609032100200000000510000030001005026000008700004009001000800004000000067300060500' },
  'naked-single': { technique: 'naked-single', place: true, puzzle: '000000010000604208090000740060000000080051000005260007000040001908005300020070009' },
  pointing: { technique: 'pointing', place: false, puzzle: '009300080860007005500008006000000040000001203600020000072000000400800350005040100' },
  claiming: { technique: 'claiming', place: false, puzzle: '000083000004900000010000039000170250001000400070500000080002070030000506120000900' },
  'naked-pair': { technique: 'naked-pair', place: false, puzzle: '070830041000400007030000000040700060021300408005000000900005280008000000000000109' },
  'x-wing': { technique: 'x-wing', place: false, puzzle: '000400070040000603000206408006000004080000900000804001100070390060000100090103007' },
  'hidden-pair': { technique: 'hidden-pair', place: false, puzzle: '050800006400000205600000000002000100700906400000000050209500730000010004030080000' },
  'naked-triple': { technique: 'naked-triple', place: false, puzzle: '020030000490000005010907000170500094002003070000006000030008010000060000000400007' },
  swordfish: { technique: 'swordfish', place: false, puzzle: '090030700004009038300000001060100800000050000002003090900000007240700600005040010' },
  skyscraper: { technique: 'skyscraper', place: false, puzzle: '106000000400000300005040008080070460570000000004080090000091000060307100000000002' },
  'two-string-kite': { technique: 'two-string-kite', place: false, puzzle: '090001700000000800800007012207000000000506000000000903580300004001000000004800060' },
  'xy-wing': { technique: 'xy-wing', place: false, puzzle: '900007001003105000000400090050000006041000780300000020080006000000702100600500004' },
};
