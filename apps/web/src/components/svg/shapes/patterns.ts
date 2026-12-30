import { dotPath, type Point, polygonPath, smoothPath } from "./curve";
import { loopingNoise, randomFrom } from "./random";
import { type Draw, ramp } from "./scene";

const columnsFor = (complexity: number) => complexity * 4;

/** Dots that swell where the noise is high, one path per size. */
export const drawDots: Draw = (settings, { width, height }, phase) => {
  const { complexity, contrast, layers, seed } = settings;
  const noise = loopingNoise(seed, phase);
  const gap = Math.max(width, height) / columnsFor(complexity);
  const bins: Point[][] = Array.from({ length: layers }, () => []);
  const [columns, rows] = [Math.floor(width / gap), Math.floor(height / gap)];
  const [left, top] = [
    (width - (columns - 1) * gap) / 2,
    (height - (rows - 1) * gap) / 2,
  ];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const level =
        0.5 +
        noise(
          (x / columnsFor(complexity)) * 4 + 0.3,
          (y / columnsFor(complexity)) * 4 + 0.7,
        ) *
          0.8;
      const bin = Math.min(layers - 1, Math.max(0, Math.floor(level * layers)));
      bins[bin]!.push([left + x * gap, top + y * gap]);
    }
  const spread = contrast / 100;
  const marks = bins.map((points, i) => {
    const t = layers < 2 ? 0.5 : i / (layers - 1);
    const size = 0.42 + (t - 0.5) * spread * 0.8;
    return {
      d: dotPath(points),
      color: ramp(settings, i, layers),
      line: Math.max(0.5, Math.round(gap * size * 10) / 10),
    };
  });
  return { marks };
};

/** A square grid pulled out of shape. */
export const drawGrid: Draw = (settings, { width, height }, phase) => {
  const { complexity, contrast, layers, seed } = settings;
  const sideways = loopingNoise(seed, phase);
  const upward = loopingNoise(seed + 101, phase);
  const gap = Math.max(width, height) / (complexity * 2.5);
  const pull = (gap * 2.6 * contrast) / 100;
  const scale = 2.6 / Math.max(width, height);
  const bend = (x: number, y: number): Point => [
    x + sideways(x * scale + 0.2, y * scale + 0.4) * pull,
    y + upward(x * scale + 0.6, y * scale + 0.1) * pull,
  ];
  const [columns, rows] = [
    Math.ceil(width / gap) + 4,
    Math.ceil(height / gap) + 4,
  ];
  const at = (x: number, y: number) =>
    bend(
      width / 2 + (x - columns / 2) * gap,
      height / 2 + (y - rows / 2) * gap,
    );
  const line = (length: number, point: (i: number) => Point) =>
    smoothPath(
      Array.from({ length: length + 1 }, (_, i) => point(i)),
      false,
    );
  const all = [
    ...Array.from({ length: columns + 1 }, (_, x) =>
      line(rows, (y) => at(x, y)),
    ),
    ...Array.from({ length: rows + 1 }, (_, y) =>
      line(columns, (x) => at(x, y)),
    ),
  ];
  const marks = Array.from({ length: layers }, (_, i) => ({
    d: all.filter((__, k) => k % layers === i).join(""),
    color: ramp(settings, i, layers),
    line: Math.max(1, Math.round(gap / 24)),
  }));
  return { marks };
};

/** Low-poly: a jittered grid cut into triangles, coloured by height. */
export const drawMesh: Draw = (settings, { width, height }, phase) => {
  const { complexity, contrast, layers, seed } = settings;
  const random = randomFrom(seed);
  const noise = loopingNoise(seed + 5, phase);
  const gap = Math.max(width, height) / complexity;
  const [columns, rows] = [
    Math.ceil(width / gap) + 1,
    Math.ceil(height / gap) + 1,
  ];
  const drift = loopingNoise(seed + 9, phase);
  const corners = Array.from(
    { length: (rows + 1) * (columns + 1) },
    (_, i): Point => {
      const [x, y] = [i % (columns + 1), Math.floor(i / (columns + 1))];
      const [jx, jy] = [random() - 0.5, random() - 0.5];
      return [
        (x - 0.5 + jx * 0.7 + drift(x * 0.7, y * 0.7 + 0.5) * 0.15) * gap,
        (y - 0.5 + jy * 0.7 + drift(x * 0.7 + 9.5, y * 0.7) * 0.15) * gap,
      ];
    },
  );
  const shades = layers * 3;
  const paths = Array.from({ length: shades }, () => "");
  const add = (...triangle: [Point, Point, Point]) => {
    const [x, y] = [0, 1].map(
      (k) => triangle.reduce((sum, p) => sum + p[k]!, 0) / 3,
    ) as [number, number];
    const slope = (x / width + y / height) / 2;
    const level =
      slope +
      noise((x / gap) * 0.45 + 0.2, (y / gap) * 0.45 + 0.6) *
        (contrast / 100) *
        0.7;
    const shade = Math.min(shades - 1, Math.max(0, Math.floor(level * shades)));
    paths[shade] += polygonPath(triangle);
  };
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const i = y * (columns + 1) + x;
      const [a, b] = [corners[i]!, corners[i + 1]!];
      const [c, d] = [corners[i + columns + 1]!, corners[i + columns + 2]!];
      if ((x + y) % 2) {
        add(a, b, c);
        add(b, d, c);
      } else {
        add(a, b, d);
        add(a, d, c);
      }
    }
  return {
    marks: paths.map((d, i) => ({ d, color: ramp(settings, i, shades) })),
  };
};
