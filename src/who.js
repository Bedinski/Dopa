// Everybody with a name: whose clothes and whose face of the library they have. The street, the conversations and the portraits all look here, so somebody is always the same person.
/* o: outfit (people.js), b: body, h: head, shape: build, top and pants: other colors for the cloth, tone: how much of the light a skin gives back, red, green and blue. Without colors they wear their clothes as they are */
const BROWN = [0.6, 0.5, 0.43], TAN = [0.84, 0.76, 0.68];
export const PERSON = {
  hero: { o: 'hero', b: 'm10', h: 'm17' },
  // the story
  teo: { o: 'jacket', b: 'cm3', h: 'cm3' },
  lou: { o: 'chef', b: 'bm6', h: 'bm7' }, vin: { o: 'cap', b: 'dm1', h: 'dm1' }, dice: { o: 'suit', b: 'bm5', h: 'bm5' }, baron: { o: 'boss', b: 'bm1', h: 'm3', top: 0xe2dac8, pants: 0xdcd2be }, sloan: { o: 'sleuth', b: 'bf4', h: 'bf4' }, fabrizio: { o: 'jacket', b: 'm3', h: 'bm2', top: 0xc84a94, pants: 0x141318 }, candy: { o: 'office', b: 'f15', h: 'f15' },
  // regulars, each on a corner of their own
  vendor: { o: 'cap', b: 'wm1', h: 'wm1' }, dealer: { o: 'hoodie', b: 'm4', h: 'm4' }, beggar: { o: 'elder', b: 'm5', h: 'm5', top: 0x6a5a44, pants: 0x3a342c }, busker: { o: 'bob', b: 'f11', h: 'f11', top: 0xc8963a, tone: BROWN }, preacher: { o: 'suit', b: 'bm3', h: 'm12', top: 0x17171b, pants: 0x141417 }, thug: { o: 'hoodie', b: 'm18', h: 'm18' },
  muscle: { o: 'muscle', b: 'sm1', h: 'sm1', shape: 'big' }, party: { o: 'party', b: 'fp1', h: 'fp1' }, camo: { o: 'camo', b: 'am5', h: 'am5' }, biker: { o: 'biker', b: 'm12', h: 'bm4', shape: 'big' }, cop: { o: 'cop', b: 'pm3', h: 'pm3' },
  corner1: { o: 'corner', b: 'f3', h: 'f3', top: 0xa8202e }, corner2: { o: 'corner', b: 'fp1', h: 'f1', top: 0xc83a7a, pants: 0x1a1518 }, corner3: { o: 'corner', b: 'fp1', h: 'f5', top: 0x1d1a22, pants: 0x6a2a5a },
  // they sell houses
  gary: { o: 'camo', b: 'am2', h: 'm5', shape: 'fat' }, krystal: { o: 'party', b: 'f17', h: 'f17', top: 0xe08ab8 }, dennis: { o: 'elder', b: 'm2', h: 'dr3', top: 0xe6e0d2, pants: 0xd8ceb8 }, chad: { o: 'tee', b: 'm8', h: 'm16', top: 0x3a7a9a, pants: 0xb8a880 }, twins: { o: 'muscle', b: 'sm1', h: 'sm4', shape: 'big' }, vlad: { o: 'suit', b: 'bm1', h: 'pm7' }, mort: { o: 'suit', b: 'bm3', h: 'm11', top: 0x121215, pants: 0x101013 }, rocco: { o: 'biker', b: 'dm1', h: 'm7', shape: 'big' },
  // they stand behind counters
  moe: { o: 'tee', b: 'm1', h: 'm20', shape: 'fat' }, gus: { o: 'boss', b: 'bm4', h: 'bm4', shape: 'fat' }, benny: { o: 'tee', b: 'm8', h: 'm6', top: 0xe4e4e2 }, karat: { o: 'suit', b: 'bm2', h: 'm14' },
  // the women you can get to know
  marisol: { o: 'gown', b: 'f4', h: 'f7', tone: TAN }, imani: { o: 'gown', b: 'bf1', h: 'bf1' }, yuki: { o: 'gown', b: 'f12', h: 'f12' }, dana: { o: 'gown', b: 'f7', h: 'sf1' }, rocky: { o: 'gown', b: 'sf2', h: 'sf2', tone: TAN }, celeste: { o: 'gown', b: 'f13', h: 'f13' }, juno: { o: 'gown', b: 'fp2', h: 'fp2' }, priya: { o: 'gown', b: 'f8', h: 'f8', top: 0x7a2a3a, tone: TAN },
};
/** a skin that gives back less light: 0 as it came, 9 much darker */
export const shadeOf = (k) => { const d = k / 9 * 0.36; return [1 - d * 0.75, 1 - d, 1 - d * 1.15]; };
/** the colors and the face of somebody by name, the way an actor wants them */
export const lookOf = (id) => { const p = PERSON[id]; return p && { face: id, top: p.top, pants: p.pants, raw: p.top === undefined && p.pants === undefined, tone: p.tone }; };
