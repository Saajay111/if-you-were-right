// Where a universe takes place. The AI picks one of these. Older universes, or a bad pick, get one from their own words.
const WORDS = {
  battlefield: 'war army soldier weapon arms missile battle military invasion troop conflict', castle: 'king queen kingdom empire medieval knight ancient roman pharaoh dynasty revolution history', map: 'trade route silk road country nation geopolitics alliance colony explorer continent migration border',
  space: 'planet star orbit astronaut moon galaxy rocket gravity space black hole satellite universe', sea: 'ocean sea fish whale coral ship reef shark tide boat plankton', ice: 'glacier ice arctic polar penguin snow frozen cold', desert: 'desert camel drought sand dune oasis', sky: 'cloud rain weather storm wind climate atmosphere carbon co2 greenhouse bird flight airplane', volcano: 'volcano earthquake lava magma tectonic plate mountain erosion rock',
  body: 'blood heart lung brain neuron cell immune muscle digestion insulin hormone organ body nerve virus', hospital: 'vaccine disease infection patient doctor epidemic pandemic medicine hospital health antibiotic flu', lab: 'chemical atom molecule reaction acid experiment dna gene enzyme quantum electron bacteria science',
  farm: 'farm crop wheat harvest cow soil farmer fertilizer irrigation agriculture', forest: 'forest tree wood bear deer fungus mushroom fire wildfire', meadow: 'rabbit wolf fox grass flower bee predator prey ecosystem insect butterfly animal plant',
  bank: 'money inflation interest bank saving loan debt tax investment currency compound stock finance government', market: 'price supply demand shop buyer seller market goods customer business economy trade store', factory: 'factory machine worker production industry assembly robot automation manufacture engine', city: 'city town traffic housing rent population urban crowd vote election rumor people',
  road: 'car road truck speed traffic driving bus skateboard bicycle friction brake crash trolley', computer: 'computer internet packet router server algorithm encryption password code data network software message sort search ai', school: 'school student homework test teacher learning memory study exam class grade', library: 'book library read language word story philosophy knowledge',
  court: 'ethics moral law justice fair prisoner dilemma rights rule court judge crime vote choice', kitchen: 'cook food recipe bake heat boil sugar kitchen bread eat', home: 'family home house sleep habit chore bedroom pet parent friend friendship', stadium: 'sport game team football basketball race athlete score goal ball competition', theatre: 'music song sound instrument art film concert dance theatre fame wave', workshop: 'build tool design bridge lever pulley gear invention structure', playground: 'play swing toy kid child balloon fun balance',
};
export const SETTINGS = Object.keys(WORDS);
const stem = w => w.replace(/(ies)$/, 'y').replace(/s$/, ''), known = SETTINGS.map(s => [s, new Set(WORDS[s].split(' ').map(stem))]);
/** Counts which setting's words turn up most. Words near the front of the list of texts count for more. */
export function settingFor(wanted, texts, fallback = 'city') {
  if (SETTINGS.includes(wanted)) return wanted; const score = new Map();
  texts.forEach((t, i) => { for (const w of new Set(String(t ?? '').toLowerCase().split(/[^a-z0-9]+/).map(stem))) for (const [s, words] of known) if (words.has(w)) score.set(s, (score.get(s) ?? 0) + 3 / (i + 1)); });
  return [...score].sort((a, b) => b[1] - a[1])[0]?.[0] ?? fallback;
}
