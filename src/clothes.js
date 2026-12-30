// Every outfit there is to buy, and what it does for you.
/** c: price. look: whose clothes they are in people.js, and the colors they come in. b: what it does (the same words skills and gear use). say: what Fabrizio thinks of it */
export const FITS = {
  hero: { n: 'Red jacket', c: 0, s: 'What you came to town in. Does nothing', b: {}, look: {}, say: "That jacket's been in a fight. The jacket lost." },
  tee: { n: 'Plain shirt', c: 180, s: 'Nobody remembers you: 12% less heat', b: { shy: 0.12 }, look: { body: 'm20', top: 0xeae6dc, pants: 0x3a4a6a }, say: "A white shirt. The cops will describe you as 'a guy'." },
  cap: { n: 'Day off', c: 320, s: 'Relaxed people learn: 8% more experience', b: { xp: 0.08 }, look: { body: 'm1', top: 0x2f7a86, pants: 0xb8a880 }, say: "You look like you're waiting for a bus. Nobody arrests that." },
  beanie: { n: 'Night shift', c: 600, s: 'Dark and forgettable: 25% less heat', b: { shy: 0.25 }, look: { body: 'm17', top: 0x17181c, pants: 0x15161a }, say: "All black. Good for nights. Bad for crossing the road." },
  loud: { n: 'Loud shirt', c: 750, s: 'People loosen up: 8% more cash', b: { cash: 0.08 }, look: { body: 'm8', top: 0xd84a7a, pants: 0xe4ddcc }, say: "In that shirt people think you're rich or on vacation." },
  muscle: { n: 'No shirt', c: 900, s: 'Fists hit half as hard again', b: { fist: 0.5 }, look: { body: 'sm1', pants: 0xc03a2a }, say: "You're paying me to take a shirt off you. I love this job." },
  chef: { n: 'Kiss the chef', c: 1100, s: 'Smells like quality: product sells for 10% more', b: { deal: 0.1 }, look: { body: 'bm7', top: 0xeae6dc, pants: 0x1c1e23 }, say: "Smart. Nobody asks a chef why there's blood on him." },
  docker: { n: 'High-vis vest', c: 1300, s: 'Takes 6% off everything that hits you', b: { armor: 0.06 }, look: { body: 'cm3' }, say: "Put on an orange vest and you can walk into any building." },
  punk: { n: 'Bad decisions', c: 1500, s: '6% more critical hits', b: { crit: 0.06 }, look: { body: 'm4' }, say: "The holes are original. So is the stain. Don't ask whose." },
  biker: { n: 'Leather', c: 2400, s: 'Takes 10% off everything that hits you', b: { armor: 0.1 }, look: { body: 'm7', top: 0x1a1a1d, pants: 0x20242c }, say: "Real leather. You'll slide a long way before it wears through." },
  camo: { n: 'Deer season', c: 2800, s: 'Guns hit 8% harder', b: { dmg: 0.08 }, look: { body: 'am5' }, say: "You know this only works in the woods, right?" },
  jacket: { n: 'Good jacket', c: 4200, s: '15% more respect', b: { rep: 0.15 }, look: { body: 'm3', top: 0x54286e, pants: 0x17151f }, say: "Now you look like the guy who owns the club." },
  suit: { n: 'Funeral suit', c: 7500, s: '15% more respect, 8% more cash', b: { rep: 0.15, cash: 0.08 }, look: { body: 'bm1', top: 0x1c1e24, pants: 0x17181c }, say: "One suit does it all: court, weddings, funerals." },
  cop: { n: 'Borrowed uniform', c: 11000, s: "Half the heat. Don't salute", b: { shy: 0.5 }, look: 'cop', rank: 3, say: "I didn't sell you this. If you salute, use the right hand." },
  boss: { n: 'Cartel chic', c: 18000, s: '25% more respect, 12% more cash, 15 more health', b: { rep: 0.25, cash: 0.12, hp: 15 }, look: { body: 'bm5', top: 0xe2dac8, pants: 0xdcd2be }, rank: 4, say: "In that you don't wait in lines anymore. You ARE the line." },
};

/** what your clothes do, in the words skills and gear use */
export const wearing = (S) => FITS[S.wear?.fit]?.b || {};
