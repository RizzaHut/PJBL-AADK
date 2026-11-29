interface PixelBorderProps {
  direction?: "horizontal" | "vertical";
  color?: string;
  className?: string;
}

const PIXEL_SIZE = 22;
const PIXEL_GAP = 0;

const PIXEL_PATTERN: [number, number][] = [
  [7, 0],
  [1, 2],
  [0, 0],
  [5, 0],
  [7, 6],
  [0, 9],
  [7, 7],
  [0, 7],
  [0, 1],
  [2, 1],
  [4, 1],
  [3, 1],
  [3, 0],
  [10, 1],
  [8, 3],
  [1, 2],
  [3, 0],
  [5, 2],
  [7, 2],
  [9, 2],
  [11, 2],
];

function buildTileSvg(color: string): string {
  const unit = PIXEL_SIZE + PIXEL_GAP;
  const cols = 14;
  const rows = 3;
  const width = cols * unit;
  const height = rows * unit;

  const rects = PIXEL_PATTERN.map(
    ([col, row]) =>
      `<rect x="${col * unit}" y="${row * unit}" width="${PIXEL_SIZE}" height="${PIXEL_SIZE}" fill="${color}" />`,
  ).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${rects}</svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export default function PixelBorder({
  direction = "horizontal",
  color = "#ffffff",
  className = "",
}: PixelBorderProps) {
  const unit = PIXEL_SIZE + PIXEL_GAP;
  const cols = 14;
  const rows = 3;
  const tileW = cols * unit;
  const tileH = rows * unit;
  const tileImage = buildTileSvg(color);

  const isHorizontal = direction === "horizontal";

  const style: React.CSSProperties = isHorizontal
    ? {
        backgroundImage: tileImage,
        backgroundRepeat: "repeat-x",
        backgroundSize: `${tileW}px ${tileH}px`,
        backgroundPosition: "0 center",
        width: "100%",
        height: `${tileH}px`,
      }
    : {
        /* Vertical: tile ke bawah, lebar = 1 tile */
        backgroundImage: tileImage,
        backgroundRepeat: "repeat-y",
        backgroundSize: `${tileW}px ${tileH}px`,
        backgroundPosition: "center 0",
        width: `${tileW}px`,
        height: "100%",
      };

  return (
    <div
      aria-hidden="true"
      className={`block shrink-0 pointer-events-none select-none ${
        isHorizontal ? "w-full" : "self-stretch"
      } ${className}`.trim()}
      style={style}
    />
  );
}
