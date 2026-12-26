// Collects the picture library. `node scripts/things.mjs index` rewrites core/things.json, the list the matcher searches.
// `node scripts/things.mjs pictures` (part of every build) writes the drawings themselves into web/public/things.
// The index also needs `npm install --no-save emojibase-data` for its search words. Normal builds don't.
// Sources: Fluent Emoji by Microsoft (MIT) and Game-icons.net (CC BY 3.0). Nothing is downloaded: both come from npm.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), at = p => new URL(p, import.meta.url), LIST = at('../../core/things.json');
const fluent = need('@iconify-json/fluent-emoji-flat/icons.json'), game = need('@iconify-json/game-icons/icons.json');

if (process.argv[2] === 'index') {
  const data = need('emojibase-data/en/data.json'), { subgroups } = need('emojibase-data/meta/groups.json'), { categories } = need('@iconify-json/fluent-emoji-flat/metadata.json');
  const key = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim(), known = new Map(data.map(e => [key(e.label), e])), kind = new Map(Object.entries(categories).flatMap(([c, l]) => l.map(n => [n, c])));
  const GROUP = [[/animal-bird/, 'bird'], [/animal-marine/, 'fish'], [/animal-bug/, 'bug'], [/animal|monkey/, 'animal'], [/plant/, 'plant'], [/food|drink|dishware/, 'food'], [/transport-ground/, 'vehicle'], [/transport-water/, 'boat'], [/transport-air/, 'flyer'], [/place-building|place-religious/, 'building'], [/place|hotel/, 'place'], [/sky-weather/, 'sky'], [/money|currency/, 'money'], [/book-paper|mail|writing/, 'paper'], [/^(face|cat-face|emotion|heart)/, 'face'], [/^(person|family|hair)/, 'person'], [/hand|body-parts/, 'hand'], [/tool|science|medical|household|office|lock|phone|computer|light-video|other-object|music|sound|clothing|arts|game|sport|event|award/, 'object']];
  const CATEGORY = { 'Animals & Nature': 'animal', 'Food & Drink': 'food', 'People & Body': 'person', 'Smileys & Emotion': 'face', 'Travel & Places': 'place', Objects: 'object', Activities: 'object', Symbols: 'sign', Flags: 'sign' };
  // Not for this app: rude or adult things, repeats in other skin tones, letters, clock faces and road-sign style symbols.
  const NO = /middle-finger|cigarette|no-one-under|sake$|swim-brief|bikini|bra$|briefs|kiss|couple-with|love-hotel|poo$|keycap|^(input|button|squared)|button$|zodiac|^(aries|taurus|gemini|cancer|leo|virgo|libra|scorpius|sagittarius|capricorn|aquarius|pisces|ophiuchus)$|thirty|oclock|o-clock|^japanese-.*(button|sign)|facing-right|-square$|^flag-|transgender|(male|female)-sign|arrow$|-hand-|blood-type|bunny-ears|identification|star-of|cross$|syringe-x/;
  const tone = n => /-(light|medium-light|medium|medium-dark|dark)$/.test(n) && fluent.icons[n.replace(/-(medium-light|medium-dark|light|medium|dark)$/, '')];
  const out = {}; let a = 0, b = 0;
  for (const n of Object.keys(fluent.icons)) {
    if (NO.test(n) || tone(n)) continue; const body = fluent.icons[n].body; if (/<(use|filter|linearGradient|radialGradient)|clip-path/.test(body)) continue;
    const e = known.get(key(n)), sub = e ? subgroups[e.subgroup] : '', g = GROUP.find(([r]) => r.test(sub))?.[1] ?? CATEGORY[kind.get(n)] ?? 'object'; if (g === 'sign' && /triangle|square|circle$|diamond$|dash|loop/.test(n)) continue;
    out[n] = [g, (e?.tags ?? []).map(key).filter(t => t && !key(n).split(' ').includes(t) && t.split(' ').length < 3).slice(0, 9).join(',')]; a++;
  }
  // Bold silhouettes for everything emoji don't cover: cannons, treaties, neurons, granaries. Gore, weapons aimed at people and adult themes stay out.
  const GORE = /blood|bleed|gore|corpse|dead|death|decapit|behead|guillotine|hang(ed|ing|man)|noose|skull|skeleton|bone|severed|impal|stab|slash|slit|throat|gut|brain-(leak|dump)|brainleak|eviscer|tortur|whip|execution|suicide|drug|cigar|smok|beer|wine|martini|pistol|gun|rifle|shotgun|bullet|sniper|revolver|uzi|ak47|m3-|mp-|p90|glock|luger|colt|steyr|famas|kill|murder|assassin|sadist|demon|devil|satan|evil|cult|vomit|pus|zombie|bikini|lips|kiss|tentacle|sacrific|crucif|burning-(skull|eye)|wound|scar|maim|chopped|cut-|hooks?$|razor|knife|dagger|shiv|poison|toxic|voodoo|vampire|ouch|slap|punch|-fist|screaming|terror|horror|fear|plague|leech|carrion|nude|naked|breast|female-legs|high-heel|lingerie|love-injection|sperm|condom|bottled-shadow|anal|butt|pee|poo|dung|pentagram|inverted|baphomet|unholy/;
  for (const n of Object.keys(game.icons)) { if (GORE.test(n) || /^\d|-\d+$|dice|card-|d4|d6|d8|d10|d12|d20|^perspective/.test(n) || out[n]) continue; out[n] = ['glyph']; b++; }
  writeFileSync(LIST, `{\n${Object.entries(out).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`); console.log(`${a} colour pictures and ${b} silhouettes, ${Math.round(readFileSync(LIST).length / 1024)} KB of index`);
} else {
  const list = JSON.parse(readFileSync(LIST, 'utf8')), to = at('../public/things/'), names = Object.keys(list), stamp = new URL('.count', to); mkdirSync(to, { recursive: true });
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== readFileSync(LIST, 'utf8').length + '') {
    for (const n of names) { const glyph = list[n][0] === 'glyph', set = glyph ? game : fluent, i = set.icons[n], w = i.width ?? set.width ?? 16, h = i.height ?? set.height ?? 16; writeFileSync(new URL(`${n}.svg`, to), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${i.left ?? 0} ${i.top ?? 0} ${w} ${h}">${i.body.replaceAll('currentColor', '#12130f')}</svg>`); }
    writeFileSync(stamp, readFileSync(LIST, 'utf8').length + '');
  }
  console.log(`${names.length} pictures ready`);
}
