import Image from "next/image";
import planner from "@/data/planner.json";
import type { PlannerData } from "@/lib/types";
import { Planner } from "@/components/Planner";
import { Help } from "@/components/Help";
import { formatDate, PYROXENE_ICON } from "@/lib/format";

const data = planner as PlannerData;
const sheetUrl = `https://docs.google.com/spreadsheets/d/${data.source.sheet}`;

export default function Home() {
  return (
    <>
      <header className="navbar">
        <div className="brand">
          <Image
            src={PYROXENE_ICON}
            alt=""
            width={28}
            height={28}
            unoptimized
            priority
          />
          <span>Pyroxene Planner</span>
        </div>
        <div className="navbar-end">
          {data.source.updated && (
            <span className="navbar-meta">
              Data {formatDate(data.source.updated)}
            </span>
          )}
          <Help sheetUrl={sheetUrl} />
        </div>
      </header>
      <main>
        <Planner data={data} />
      </main>
      <footer className="footer">
        <p>
          Made by{" "}
          <a
            href="https://github.com/hamllock"
            target="_blank"
            rel="noreferrer"
          >
            hamlock
          </a>
        </p>
        <p>
          Banner and income data from the{" "}
          <a href={sheetUrl} target="_blank" rel="noreferrer">
            Pyroxene Memo Planner
          </a>
          . Student art and icons from{" "}
          <a href="https://schaledb.com" target="_blank" rel="noreferrer">
            SchaleDB
          </a>
          .
        </p>
        <p>
          This website is in no way affiliated or endorsed by NEXON Games Co.,
          Ltd. or Yostar, Inc.
        </p>
      </footer>
    </>
  );
}
