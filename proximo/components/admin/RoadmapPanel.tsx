import type { ReactElement } from "react";
import type { RoadmapColumn } from "@/lib/server/roadmap";

export function RoadmapPanel({ columns }: { columns: RoadmapColumn[] }): ReactElement {
  return (
    <section aria-labelledby="ad-roadmap" className="ad-panel">
      <h2 id="ad-roadmap">Roadmap and ideas</h2>
      {columns.length === 0 ? <p className="ad-empty">No roadmap file found (data/admin/roadmap.json).</p> : (
        <div className="ad-roadmap">
          {columns.map((column) => (
            <div key={column.name}>
              <h3>{column.name}</h3>
              <ul>
                {column.items.map((item) => (
                  <li key={item.title}>
                    <b>{item.title}</b>{item.tag ? <span className="ad-tag">{item.tag}</span> : null}
                    {item.note ? <p>{item.note}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
