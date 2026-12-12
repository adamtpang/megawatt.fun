/** The Austin ZIP code map, drawn once at build time. The pages used to ship every outline as longitude and latitude
    pairs and project them in the browser, so each outline travelled twice: once as numbers, once as the drawn path.
    Now the build projects them into short whole-number paths, and the browser is only handed those. */
export type AustinMap = {
  w: number; h: number;
  areas: Record<string, string>;            // ZIP code -> SVG path, for every outline on the map
  labels: Record<string, [number, number]>; // ZIP code -> where its label sits
};

type Shapes = Record<string, [number, number][][]>;
type Points = Record<string, [number, number]>;

const W = 1120, H = 1040, PAD = 16;

export function drawMap(shapes: Shapes, points: Points): AustinMap {
  const all = Object.values(shapes).flatMap((rings) => rings.flat());
  const lons = all.map((p) => p[0]), lats = all.map((p) => p[1]);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2, midLon = (Math.min(...lons) + Math.max(...lons)) / 2;
  const k = Math.cos((midLat * Math.PI) / 180);
  const s = Math.min((W - PAD * 2) / ((Math.max(...lons) - Math.min(...lons)) * k), (H - PAD * 2) / (Math.max(...lats) - Math.min(...lats)));
  const x = (lon: number) => Math.round(W / 2 + (lon - midLon) * k * s), y = (lat: number) => Math.round(H / 2 - (lat - midLat) * s);
  // Each ring starts with an absolute point and continues with whole-number steps from the point before.
  const ring = (pts: [number, number][]) => {
    let px = x(pts[0][0]), py = y(pts[0][1]), d = `M${px} ${py}`;
    for (const p of pts.slice(1)) {
      const nx = x(p[0]), ny = y(p[1]);
      if (nx === px && ny === py) continue;
      d += `l${nx - px} ${ny - py}`;
      px = nx; py = ny;
    }
    return d + "z";
  };
  const areas: AustinMap["areas"] = {}, labels: AustinMap["labels"] = {};
  for (const zip of Object.keys(shapes).sort()) areas[zip] = shapes[zip].map(ring).join("");
  for (const zip of Object.keys(points)) if (shapes[zip]) labels[zip] = [x(points[zip][1]), y(points[zip][0])];
  return { w: W, h: H, areas, labels };
}
