// Paint schemes, one per airframe, plus "flat" (every part one colour) for the shape check.
// Every scheme splits light upper surfaces from a dark belly so the attitude reads when small,
// and carries a bright glint colour for the canopy or windshield highlight.

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

const FLAT = rgb(0x9aa0a8);

export const LIVERIES = {
  flat: {
    body: FLAT, trim: FLAT, accent: FLAT, wing: FLAT, glass: FLAT, glint: FLAT,
    metal: FLAT, tyre: FLAT, prop: FLAT, belly: FLAT,
  },
  // Heron U-7, Shelf Survey Co.: cerulean wings (the complement of the red rock), white fuselage
  // over a deep teal belly, signal-orange tips.
  survey: {
    body: rgb(0xfbf8f0), trim: rgb(0x0a4f78), accent: rgb(0xff6614), wing: rgb(0x14a2d8), glass: rgb(0x1a2834), glint: rgb(0xffffff),
    metal: rgb(0x8c939a), tyre: rgb(0x1c1c1e), prop: rgb(0x26282c), belly: rgb(0x0c3f66),
  },
  // Kestrel T-2 trainer: sunflower yellow top, navy belly, white rudder and tips.
  trainer: {
    body: rgb(0xf7c62a), trim: rgb(0x16224a), accent: rgb(0xfafafa), wing: rgb(0xf9cf3e), glass: rgb(0x223448), glint: rgb(0xffffff),
    metal: rgb(0x8c939a), tyre: rgb(0x1c1c1e), prop: rgb(0x26282c), belly: rgb(0x1d2a58),
  },
  // Condor B-9 twin: white top, charcoal belly, crimson cheat line and rudder, gold bands.
  twin: {
    body: rgb(0xf6f6f8), trim: rgb(0xa8192a), accent: rgb(0xf0b030), wing: rgb(0xfbfbfc), glass: rgb(0x1a2430), glint: rgb(0xffffff),
    metal: rgb(0x8c939a), tyre: rgb(0x1c1c1e), prop: rgb(0x26282c), belly: rgb(0x34383f),
  },
};
