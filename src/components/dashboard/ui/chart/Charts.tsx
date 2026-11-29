import { angka } from "@/lib/format";

/**
 * Grafik SVG buatan sendiri (port dari AADK.chart di prototipe). Murni Server
 * Component, tanpa JavaScript klien. Tooltip memakai <title> bawaan SVG.
 */

export const WARNA = {
  blue: "#006FCD",
  soft: "#8CCBFD",
  orange: "#EF542B",
  green: "#91BC79",
  ok: "#4D7139",
  warn: "#F57C00",
  err: "#DF1C1C",
  info: "#1F53A2",
} as const;

const W = 520;
const H = 220;
const PAD = { l: 52, r: 20, t: 12, b: 26 };
const FONT_MONO = "ui-monospace,Menlo,Consolas,monospace";

/** Batas atas sumbu: kelipatan 4 supaya keempat garis bantu berupa bilangan bulat rata. */
function batasAtas(v: number): number {
  return Math.max(4, Math.ceil(v / 4) * 4);
}

function Sumbu({ max, langkah = 4 }: { max: number; langkah?: number }) {
  return (
    <>
      {Array.from({ length: langkah + 1 }, (_, i) => {
        const y = PAD.t + ((H - PAD.t - PAD.b) * i) / langkah;
        const nilai = Math.round(max - (max * i) / langkah);
        return (
          <g key={i}>
            <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="#E1E5EB" />
            <text x={PAD.l - 8} y={y + 4} textAnchor="end" fontSize="12" fontFamily={FONT_MONO} fill="#4B5563">
              {angka(nilai)}
            </text>
          </g>
        );
      })}
    </>
  );
}

function Label({ x, teks }: { x: number; teks: string }) {
  return (
    <text x={x} y={H - 8} textAnchor="middle" fontSize="12" fontFamily={FONT_MONO} fill="#4B5563">
      {teks}
    </text>
  );
}

interface LineChartProps {
  label: string; // aria-label ringkasan untuk pembaca layar
  labels: string[];
  nilai: number[];
  warna?: string;
  area?: boolean;
}

export function LineChart({ label, labels, nilai, warna = WARNA.blue, area = true }: LineChartProps) {
  const max = batasAtas(Math.max(...nilai) * 1.1);
  const n = Math.max(labels.length - 1, 1);
  const X = (i: number) => PAD.l + ((W - PAD.l - PAD.r) * i) / n;
  const Y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max);
  const titik = nilai.map((v, i) => `${X(i)},${Y(v)}`).join(" ");

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <Sumbu max={max} />
      {area ? (
        <polygon
          points={`${PAD.l},${H - PAD.b} ${titik} ${W - PAD.r},${H - PAD.b}`}
          fill={warna}
          opacity=".08"
        />
      ) : null}
      <polyline points={titik} fill="none" stroke={warna} strokeWidth="2" strokeLinejoin="round" />
      {nilai.map((v, i) => (
        <circle key={i} cx={X(i)} cy={Y(v)} r="3" fill="#fff" stroke={warna} strokeWidth="2">
          <title>{`${labels[i]}: ${angka(v)}`}</title>
        </circle>
      ))}
      {labels.map((l, i) => (
        <Label key={i} x={X(i)} teks={l} />
      ))}
    </svg>
  );
}

interface BarChartProps {
  label: string;
  labels: string[];
  nilai: number[];
  warna?: string[];
}

export function BarChart({ label, labels, nilai, warna }: BarChartProps) {
  const max = batasAtas(Math.max(...nilai) * 1.1);
  const lebarSlot = (W - PAD.l - PAD.r) / labels.length;

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <Sumbu max={max} />
      {nilai.map((v, i) => {
        const tinggi = (H - PAD.t - PAD.b) * (v / max);
        const x = PAD.l + lebarSlot * i + lebarSlot * 0.22;
        return (
          <g key={i}>
            <rect
              x={x}
              y={H - PAD.b - tinggi}
              width={lebarSlot * 0.56}
              height={tinggi}
              rx="5"
              fill={warna?.[i] ?? WARNA.blue}
            >
              <title>{`${labels[i]}: ${angka(v)}`}</title>
            </rect>
            <Label x={x + lebarSlot * 0.28} teks={labels[i]} />
          </g>
        );
      })}
    </svg>
  );
}

export interface SeriBertumpuk {
  label: string;
  warna: string;
  nilai: number[];
}

export function StackedChart({
  label,
  labels,
  seri,
}: {
  label: string;
  labels: string[];
  seri: SeriBertumpuk[];
}) {
  const total = labels.map((_, i) => seri.reduce((a, s) => a + s.nilai[i], 0));
  const max = batasAtas(Math.max(...total) * 1.1);
  const lebarSlot = (W - PAD.l - PAD.r) / labels.length;

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <Sumbu max={max} />
      {labels.map((l, i) => {
        let tumpuk = 0;
        return (
          <g key={i}>
            {seri.map((s) => {
              const tinggi = (H - PAD.t - PAD.b) * (s.nilai[i] / max);
              const y = H - PAD.b - tinggi - tumpuk;
              tumpuk += tinggi;
              return (
                <rect
                  key={s.label}
                  x={PAD.l + lebarSlot * i + lebarSlot * 0.24}
                  y={y}
                  width={lebarSlot * 0.52}
                  height={tinggi}
                  fill={s.warna}
                >
                  <title>{`${s.label} ${l}: ${angka(s.nilai[i])}`}</title>
                </rect>
              );
            })}
            <Label x={PAD.l + lebarSlot * i + lebarSlot * 0.5} teks={l} />
          </g>
        );
      })}
    </svg>
  );
}

export interface SegmenDonat {
  label: string;
  nilai: number;
  warna: string;
}

export function DonutChart({ label, segmen }: { label: string; segmen: SegmenDonat[] }) {
  const jumlahTotal = segmen.reduce((a, s) => a + s.nilai, 0);
  const total = jumlahTotal || 1;
  const R = 62;
  const r = 38;
  const cx = 84;
  const cy = 84;
  const titik = (rad: number, a: number) => `${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`;

  const irisan = segmen.map((s, index) => {
    const nilaiSebelum = segmen
      .slice(0, index)
      .reduce((jumlah, item) => jumlah + item.nilai, 0);
    const a0 = -Math.PI / 2 + (nilaiSebelum / total) * Math.PI * 2;
    const a1 = a0 + (s.nilai / total) * Math.PI * 2;
    const besar = a1 - a0 > Math.PI ? 1 : 0;
    // Satu segmen penuh (360 derajat) tidak bisa digambar sebagai satu busur; potong sedikit.
    const akhir = s.nilai === total ? a1 - 0.0001 : a1;
    const d = `M ${titik(R, a0)} A ${R} ${R} 0 ${besar} 1 ${titik(R, akhir)} L ${titik(r, akhir)} A ${r} ${r} 0 ${besar} 0 ${titik(r, a0)} Z`;
    return { s, d };
  });

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 168 168" role="img" aria-label={label}>
        {irisan.map(({ s, d }) => (
          <path key={s.label} d={d} fill={s.warna}>
            <title>{`${s.label}: ${angka(s.nilai)} (${Math.round((s.nilai / total) * 100)}%)`}</title>
          </path>
        ))}
        <text x="84" y="80" textAnchor="middle" fontSize="19" fontWeight="500" fill="#242424">
          {angka(jumlahTotal)}
        </text>
        <text x="84" y="97" textAnchor="middle" fontSize="12" fontFamily={FONT_MONO} fill="#4B5563">
          total
        </text>
      </svg>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {segmen.map((s) => (
          <li key={s.label} style={{ margin: "5px 0", fontSize: 13 }}>
            <i
              style={{
                width: 9,
                height: 9,
                borderRadius: 3,
                display: "inline-block",
                marginRight: 8,
                background: s.warna,
              }}
            />
            {s.label}{" "}
            <span style={{ color: "#606060" }}>
              — {angka(s.nilai)} ({Math.round((s.nilai / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Kartu pembungkus grafik: judul + catatan. */
export function ChartCard({
  judul,
  catatan,
  children,
}: {
  judul: string;
  catatan?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="chart-card">
      <div className="chart-head">
        <div className="chart-title">{judul}</div>
        {catatan ? <div className="chart-note">{catatan}</div> : null}
      </div>
      {children}
    </div>
  );
}
