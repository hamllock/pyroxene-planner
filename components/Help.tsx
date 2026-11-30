"use client";

import { useRef, type ReactNode } from "react";

function sections(sheetUrl: string): { title: string; items: ReactNode[] }[] {
  return [
    {
      title: "Standings",
      items: ["Enter the pyroxene and recruitment tickets you have right now. Everything else is projected from these."],
    },
    {
      title: "Income and spending",
      items: [
        "Switch off any income you don't collect, and switch on the packs you buy. Each switch shows what it's worth.",
        "Pick your Tactical Challenge rank and usual Total Assault rank.",
        "Base income per week adds up the switches and your Tactical Challenge rank. Raids, events and story rewards come on top of it.",
        "Set how many times you refresh AP with pyroxene each day.",
        "Pull rebates add the free pulls you get from pulling on a banner.",
      ],
    },
    {
      title: "Timeline",
      items: [
        "Each row is one week. A banner spans all the weeks it runs.",
        "Icon borders show attack type: red Explosive, gold Piercing, blue Mystic, purple Sonic. The first student is the featured one.",
        "Click a student icon to open their SchaleDB page.",
        "Raid icons: gold coin Total Assault, silver coin Grand Assault, green coin Joint Firing Drill, orange tower Final Restriction Release. Hover one for its name.",
        "Click a week's income to see where it comes from.",
        "Type the pulls you plan to do in Pulls. Tickets are used first.",
        "Use Adjust for anything else, such as +600 for a gift or -1200 for a purchase.",
        "Pyroxene shows your balance after that week. Red means you run out.",
        "Can pull is how many pulls you could afford that week before spending.",
      ],
    },
    {
      title: "Goal",
      items: ["Choose a banner and how many pulls you want. It shows whether you'll have enough by then, counting the pulls you've planned before it."],
    },
    {
      title: "Data",
      items: [
        <>
          Banners and one-time income come from the{" "}
          <a href={sheetUrl} target="_blank" rel="noreferrer">
            Pyroxene Memo Planner
          </a>{" "}
          and update daily.
        </>,
        "Future banners are predictions from the JP server and can change.",
        "Your inputs are saved in this browser only.",
      ],
    },
  ];
}

export function Help({ sheetUrl }: { sheetUrl: string }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className="icon-btn" aria-label="How to use" onClick={() => dialog.current?.showModal()}>
        ?
      </button>
      <dialog
        ref={dialog}
        className="modal"
        aria-labelledby="help-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="modal-content">
          <div className="modal-header">
            <h2 id="help-title">How to use</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </div>
          <div className="modal-body">
            {sections(sheetUrl).map((section) => (
              <section key={section.title}>
                <h3>{section.title}</h3>
                <ul>
                  {section.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
