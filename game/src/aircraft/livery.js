// Paint schemes for the Shelf Survey Co. utility plane. "flat" paints every part one colour for
// the shape check; "survey" is the flying livery: cream body, deep teal trim, signal-orange tips.

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

export const LIVERIES = {
  flat: {
    body: rgb(0x9aa0a8), trim: rgb(0x9aa0a8), accent: rgb(0x9aa0a8), wing: rgb(0x9aa0a8), glass: rgb(0x9aa0a8),
    metal: rgb(0x9aa0a8), tyre: rgb(0x9aa0a8), prop: rgb(0x9aa0a8), belly: rgb(0x9aa0a8),
  },
  survey: {
    body: rgb(0xf2ece0), trim: rgb(0x14506e), accent: rgb(0xf26a1b), wing: rgb(0xf6f1e6), glass: rgb(0x1c2a36),
    metal: rgb(0x8c939a), tyre: rgb(0x1c1c1e), prop: rgb(0x26282c), belly: rgb(0xd8d2c4),
  },
};
