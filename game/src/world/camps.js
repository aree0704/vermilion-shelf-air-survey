// Survey camps out on the terraces: flat cleared ground for supply drops. The heightmap levels a
// round pad under each one, like it does under the airstrips.

export const CAMPS = [
  { id: 'butte-camp', name: 'BUTTE CAMP', x: -2300, z: 1700, radius: 150 },
  { id: 'spring-camp', name: 'SPRING CAMP', x: 1500, z: -2600, radius: 130 },
];

export function getCamp(id) {
  return CAMPS.find((camp) => camp.id === id) || CAMPS[0];
}
