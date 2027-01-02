/** Direction to the sun at an hour of the day, for a northern summer.
 * x is east, y is up, z is south. */
export function sunAt(hour, declination = 13, latitude = 51) {
  const r = Math.PI / 180, H = (hour - 12) * 15 * r, d = declination * r, l = latitude * r;
  const u = Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(H), n = Math.sin(d) * Math.cos(l) - Math.cos(d) * Math.cos(H) * Math.sin(l);
  return [-Math.cos(d) * Math.sin(H), u, -n];
}
