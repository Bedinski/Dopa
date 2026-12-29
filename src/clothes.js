// Every outfit there is to buy, and what it does for you.
/** c: price. look: colors it comes in. b: what it does (the same words skills and gear use). say: what Fabrizio thinks of it */
export const FITS = {
  hero: { n: 'Red jacket', c: 0, s: 'What you came to town in. Does nothing', b: {}, look: {}, say: "That jacket's been in a fight. The jacket lost." },
  tee: { n: 'Plain shirt', c: 180, s: 'Nobody remembers you: 12% less heat', b: { shy: 0.12 }, look: { top: 0xf4f0e6, top2: 0xf4f0e6, pants: 0x3a4a6a, pants2: 0x3a4a6a }, say: "A white shirt. The cops will describe you as 'a guy'." },
  cap: { n: 'Day off', c: 320, s: 'Relaxed people learn: 8% more experience', b: { xp: 0.08 }, look: { top: 0x2f7a86, top2: 0xf4f0e6, hat: 0x2f7a86, pants: 0xc8b890, pants2: 0xc8b890 }, say: "You look like you're waiting for a bus. Nobody arrests that." },
  beanie: { n: 'Night shift', c: 600, s: 'Dark and forgettable: 25% less heat', b: { shy: 0.25 }, look: { top: 0x1c1e24, top2: 0x2a2c34, hat: 0x111216, pants: 0x1c1e24, pants2: 0x1c1e24, shoe: 0x111216, sole: 0x111216 }, say: "All black. Good for nights. Bad for crossing the road." },
  loud: { n: 'Loud shirt', c: 750, s: 'People loosen up: 8% more cash', b: { cash: 0.08 }, look: { top: 0xff5f8a, top2: 0xf6e04a, acc: 0x2fc4c0, pants: 0xf4f0e6, pants2: 0xf4f0e6, hat: 0xf2dfb8 }, say: "In that shirt people think you're rich or on vacation." },
  muscle: { n: 'No shirt', c: 900, s: 'Fists hit half as hard again', b: { fist: 0.5 }, look: { pants: 0xd8412f, pants2: 0xd8412f, acc: 0xf2c23c, shoe: 0xf4f0e6 }, say: "You're paying me to take a shirt off you. I love this job." },
  chef: { n: 'Kiss the chef', c: 1100, s: 'Smells like quality: product sells for 10% more', b: { deal: 0.1 }, look: { top: 0xf4f0e6, top2: 0xf4f0e6, acc: 0xd8412f, pants: 0x23252b, pants2: 0x23252b }, say: "Smart. Nobody asks a chef why there's blood on him." },
  docker: { n: 'Hard hat', c: 1300, s: 'Takes 6% off everything that hits you', b: { armor: 0.06 }, look: { top: 0x3c5a78, top2: 0x3c5a78, acc: 0xff8a2c, hat: 0xf2c23c, pants: 0x3a3f4a, pants2: 0x3a3f4a }, say: "Put on a hard hat and you can walk into any building." },
  punk: { n: 'Bad decisions', c: 1500, s: '6% more critical hits', b: { crit: 0.06 }, look: { top: 0x111216, top2: 0xd8202a, hair: 0x7dff5a, pants: 0x2a2c34, pants2: 0x2a2c34, metal: 0xd8dce0 }, say: "The hair takes two hours. The regret takes about a week." },
  biker: { n: 'Leather', c: 2400, s: 'Takes 10% off everything that hits you', b: { armor: 0.1 }, look: { top: 0x23252b, top2: 0x23252b, acc: 0xd8412f, pants: 0x2a3448, pants2: 0x2a3448, shoe: 0x111216 }, say: "Real leather. You'll slide a long way before it wears through." },
  camo: { n: 'Deer season', c: 2800, s: 'Guns hit 8% harder', b: { dmg: 0.08 }, look: { top: 0x4a5a32, top2: 0x2c3420, acc: 0x8a7a4c, pants: 0x4a5a32, pants2: 0x2c3420, hat: 0x3c4a2c }, say: "You know this only works in the woods, right?" },
  jacket: { n: 'Good jacket', c: 4200, s: '15% more respect', b: { rep: 0.15 }, look: { top: 0x6b2fa0, top2: 0x4a1f78, acc: 0x4a1f78, pants: 0x1c1830, pants2: 0x1c1830 }, say: "Now you look like the guy who owns the club." },
  suit: { n: 'Funeral suit', c: 7500, s: '15% more respect, 8% more cash', b: { rep: 0.15, cash: 0.08 }, look: { top: 0x24262e, top2: 0x1a1c22, acc: 0x1a1c22, pants: 0x1a1c22, pants2: 0x1a1c22, shoe: 0x111114, sole: 0x111114 }, say: "One suit does it all: court, weddings, funerals." },
  cop: { n: 'Borrowed uniform', c: 11000, s: "Half the heat. Don't salute", b: { shy: 0.5 }, look: 'cop', rank: 3, say: "I didn't sell you this. If you salute, use the right hand." },
  boss: { n: 'Cartel chic', c: 18000, s: '25% more respect, 12% more cash, 15 more health', b: { rep: 0.25, cash: 0.12, hp: 15 }, look: { top: 0xf4efe4, top2: 0xe8e0cf, acc: 0xe8e0cf, pants: 0xe8e0cf, pants2: 0xe8e0cf, shoe: 0x6a3a22, sole: 0x3a2014, hair: 0x181210, metal: 0xe0b04c }, rank: 4, say: "In that you don't wait in lines anymore. You ARE the line." },
};

/** what your clothes do, in the words skills and gear use */
export const wearing = (S) => FITS[S.wear?.fit]?.b || {};
