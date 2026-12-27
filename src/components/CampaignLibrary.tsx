import { lazy, useMemo, useState } from "react";
import { ArrowRight, Books, MagnifyingGlass } from "@phosphor-icons/react";
import { catalog, kindLabel } from "../game/catalog";
import { PLAYABLE_INVESTIGATORS } from "../game/data";
import { CHAPTERS, chapterNumeral } from "../game/scenario";
import { matchesSearch } from "../game/search";
import { Button } from "./Common";
import { useCatalog } from "./useCatalog";
import type { ManualStart } from "./ManualTable";
import "../campaign-library.css";

const ManualTable = lazy(() =>
  import("./ManualTable").then((m) => ({ default: m.ManualTable })),
);

export function CampaignLibrary({
  onPlay,
  initialInvestigator,
  onChapter,
  onCards,
  hasGame,
}: {
  onPlay: () => void;
  initialInvestigator?: string;
  onChapter: (code: string) => void;
  onCards: (productCode?: string) => void;
  hasGame: boolean;
}) {
  const [manual, setManual] = useState<ManualStart | undefined>(
    initialInvestigator ? { investigator: initialInvestigator } : undefined,
  );
  const { cards } = useCatalog();
  const scenarios = useMemo(
    () =>
      new Map(
        cards
          .filter((c) => c.type_code === "scenario")
          .map((c) => [c.code, c.name]),
      ),
    [cards],
  );
  const beginManual = (start: ManualStart) => {
    setManual(start);
    window.scrollTo(0, 0);
  };
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const products = useMemo(
    () =>
      catalog.products.filter(
        (product) =>
          (kind === "all" || product.kind === kind) &&
          matchesSearch(
            `${product.name} ${product.cycleName} ${product.code} ${kindLabel(product.kind)}`,
            query,
          ),
      ),
    [query, kind],
  );
  const legacyLink = new URLSearchParams(window.location.hash.slice(1)).has(
    "investigation",
  );
  if (manual)
    return (
      <ManualTable
        initial={manual}
        exit={() => {
          setManual(undefined);
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <section
      className="page-content campaign-library"
      aria-label="Campaign and expansion library"
    >
      <div className="eyebrow">The wider investigation</div>
      <h1>Expansions &amp; campaigns</h1>
      <p className="page-subtitle">
        Play in your browser. Explore the collection at your own pace.
      </p>
      {legacyLink && (
        <p className="campaign-library-notice" role="status">
          This link belongs to a separate rules-engine investigation. It cannot
          be opened in the browser game. Its original save has not been changed.
        </p>
      )}
      <article className="campaign-browser-case campaign-table-link">
        <div>
          <span className="eyebrow">MANUAL PLAY</span>
          <h2>Bring your own campaign guide</h2>
          <p>
            Use all {catalog.counts.cardCount.toLocaleString()} card
            definitions. Choose encounter sets, import decks and resolve special
            rules yourself. The manual table has its own save.
          </p>
        </div>
        <Button secondary onClick={() => beginManual({})}>
          Open manual table <ArrowRight size={16} />
        </Button>
      </article>
      <article className="campaign-browser-case campaign-scenarios">
        <div className="campaign-scenarios-intro">
          <span className="eyebrow">
            SCRIPTED PLAY · {CHAPTERS.length} SCENARIOS
          </span>
          <h2>Choose an investigation</h2>
          <p>
            Lead 1–3 investigators with {PLAYABLE_INVESTIGATORS.length} starter
            decks. Your progress saves on this device. Export a backup from
            Settings &amp; saves to move it.
          </p>
          <p>
            Start at chapter I to carry your decks and campaign record forward.
            Starting a later chapter here gives you a fresh party.
          </p>
        </div>
        <Button onClick={onPlay} arrow>
          {hasGame ? "Return to your investigation" : "Choose party & play"}
        </Button>
        <div className="campaign-index">
          {[...new Set(CHAPTERS.map((c) => c.campaign))].map((name) => (
            <div key={name} className="campaign-chapter-list">
              <h3>{name}</h3>
              {CHAPTERS.filter((c) => c.campaign === name).map((c) => (
                <button
                  type="button"
                  data-chapter={c.code}
                  onClick={() => onChapter(c.code)}
                  key={c.code}
                >
                  <small>{chapterNumeral({ scenarioId: c.code })}</small>
                  {c.name}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="campaign-adaptation">
          These browser adaptations use the supplied cards and original
          connecting story. Setup and outcomes can differ from the printed
          guides.
        </p>
      </article>
      <div className="campaign-catalog-heading">
        <div>
          <h2>
            <Books size={24} aria-hidden="true" /> Explore the imported
            collection
          </h2>
          <p>
            {catalog.counts.cardCount.toLocaleString()} card definitions across{" "}
            {catalog.products.length} products. The playable scenarios are
            listed above. Story cards stay sealed until you choose to reveal
            them.
          </p>
        </div>
        <Button secondary onClick={() => onCards()}>
          Open card archive <ArrowRight size={16} />
        </Button>
      </div>
      <div className="campaign-library-filters">
        <label>
          <span>Search products</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Campaign, expansion or product code…"
          />
        </label>
        <label>
          <span>Product category</span>
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="all">All product categories</option>
            {[...new Set(catalog.products.map((product) => product.kind))]
              .sort()
              .map((value) => (
                <option key={value} value={value}>
                  {kindLabel(value)}
                </option>
              ))}
          </select>
        </label>
        {(query || kind !== "all") && (
          <Button
            secondary
            onClick={() => {
              setQuery("");
              setKind("all");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      <p role="status" aria-atomic="true">
        {products.length} {products.length === 1 ? "product" : "products"} found
      </p>
      {!products.length && (
        <div className="empty-state">
          <MagnifyingGlass size={32} aria-hidden="true" />
          <h2>No products found.</h2>
          <p>Try a different name or clear the filters.</p>
        </div>
      )}
      <div className="collection-products">
        {products.map((product) => {
          const cases = product.cardCodes
            .filter((code) => scenarios.has(code))
            .sort();
          return (
            <article key={product.code}>
              <span className="eyebrow">{kindLabel(product.kind)}</span>
              <h2>{product.name}</h2>
              <p>{product.cycleName}</p>
              <p>
                {product.cardCodes.length} card definitions · Collection
                available
              </p>
              {cases.length > 0 && (
                <details className="manual-chapters">
                  <summary>
                    Set up manual play · {cases.length}{" "}
                    {cases.length === 1 ? "scenario" : "scenarios"}
                  </summary>
                  {cases.map((code) => (
                    <button
                      type="button"
                      key={code}
                      data-manual-chapter={code}
                      onClick={() => beginManual({ scenario: code })}
                    >
                      {scenarios.get(code)}{" "}
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  ))}
                </details>
              )}
              <Button
                secondary
                aria-label={`Browse cards: ${product.name}`}
                onClick={() => onCards(product.code)}
              >
                Browse cards <ArrowRight size={16} />
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
