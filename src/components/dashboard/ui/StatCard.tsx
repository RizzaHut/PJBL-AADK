import { Icon } from "./Icon";
import type { NamaIkon } from "./icons";

export type NadaStat = "putih" | "orange" | "green" | "blue" | "black";

interface StatCardProps {
  label: string;
  nilai: string;
  ikon: NamaIkon;
  nada?: NadaStat;
  keterangan?: string;
  kecil?: boolean;
}

export function StatCard({ label, nilai, ikon, nada = "putih", keterangan, kecil }: StatCardProps) {
  return (
    <div className={nada === "putih" ? "stat" : `stat ${nada}`}>
      <span className="stat-ico">
        <Icon nama={ikon} />
      </span>
      <div className={kecil ? "stat-num sm" : "stat-num"}>{nilai}</div>
      <div className="stat-cap">{label}</div>
      {keterangan ? <div className="stat-cap">{keterangan}</div> : null}
    </div>
  );
}
