import { useState } from "react";

const SAMPLE_INPUT = `A->B
A->C
B->D
C->E
E->F
X->Y
Y->Z
Z->X
G->H
G->H
G->I
hello`;

const DEFAULT_BASE_URL = "http://localhost:3000";

function parseInput(text) {
  return text
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function renderTreeNodes(nodeName, branch) {
  const entries = Object.entries(branch || {});

  return (
    <li key={nodeName} className="tree-node">
      <span className="tree-label">{nodeName}</span>
      {entries.length > 0 ? (
        <ul className="tree-children">
          {entries.map(([childName, childBranch]) =>
            renderTreeNodes(childName, childBranch)
          )}
        </ul>
      ) : null}
    </li>
  );
}

function HierarchyCard({ hierarchy }) {
  const isCycle = hierarchy.has_cycle === true;
  const [rootKey, rootBranch] = Object.entries(hierarchy.tree || {})[0] || [];

  return (
    <article className="panel hierarchy-card">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Hierarchy</p>
          <h3>{hierarchy.root}</h3>
        </div>
        <span className={`badge ${isCycle ? "danger" : "success"}`}>
          {isCycle ? "Cycle detected" : `Depth ${hierarchy.depth}`}
        </span>
      </div>

      {isCycle ? (
        <p className="muted">This group contains a cycle, so no tree is shown.</p>
      ) : (
        <div className="tree-wrapper">
          <ul className="tree-root">{renderTreeNodes(rootKey, rootBranch)}</ul>
        </div>
      )}
    </article>
  );
}

export default function App() {
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL);
  const [input, setInput] = useState(SAMPLE_INPUT);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const payload = {
        data: parseInput(input),
      };

      const response = await fetch(`${baseUrl.replace(/\/$/, "")}/bfhl`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(responseData?.message || "Request failed.");
      }

      setResult(responseData);
    } catch (requestError) {
      setError(
        requestError.message ||
          "The API request failed. Check the backend URL and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const edges = parseInput(input);

  return (
    <div className="app-shell">
      <div className="background-orb orb-one" />
      <div className="background-orb orb-two" />

      <main className="layout">
        <section className="hero panel">
          <p className="eyebrow">SRM Full Stack Engineering Challenge</p>
          <h1>BFHL Hierarchy Viewer</h1>
          <p className="hero-copy">
            Enter edge data, connect the UI to your backend, and view trees,
            cycles, invalid entries, duplicate edges, and the JSON response.
          </p>
        </section>

        <section className="panel">
          <form onSubmit={handleSubmit} className="form-grid">
            <label className="field">
              <span>Backend Base URL</span>
              <input
                type="url"
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="https://your-backend.onrender.com"
                required
              />
            </label>

            <label className="field">
              <span>Edge Input</span>
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={12}
                placeholder="Enter edges separated by commas or new lines"
              />
            </label>

            <div className="form-footer">
              <div className="input-hint">
                <span className="badge neutral">{edges.length} parsed items</span>
                <span className="muted">
                  Supports comma-separated or newline-separated input.
                </span>
              </div>
              <button type="submit" disabled={loading}>
                {loading ? "Processing..." : "Submit to /bfhl"}
              </button>
            </div>
          </form>
        </section>

        {error ? (
          <section className="panel error-panel">
            <h2>Request Error</h2>
            <p>{error}</p>
          </section>
        ) : null}

        {result ? (
          <>
            <section className="grid two-col">
              <article className="panel">
                <p className="eyebrow">Identity</p>
                <div className="stack">
                  <div>
                    <span className="meta-label">User ID</span>
                    <strong>{result.user_id}</strong>
                  </div>
                  <div>
                    <span className="meta-label">Email</span>
                    <strong>{result.email_id}</strong>
                  </div>
                  <div>
                    <span className="meta-label">Roll Number</span>
                    <strong>{result.college_roll_number}</strong>
                  </div>
                </div>
              </article>

              <article className="panel">
                <p className="eyebrow">Summary</p>
                <div className="summary-grid">
                  <div className="summary-card">
                    <span className="meta-label">Valid Trees</span>
                    <strong>{result.summary.total_trees}</strong>
                  </div>
                  <div className="summary-card">
                    <span className="meta-label">Cycles</span>
                    <strong>{result.summary.total_cycles}</strong>
                  </div>
                  <div className="summary-card">
                    <span className="meta-label">Largest Root</span>
                    <strong>{result.summary.largest_tree_root || "-"}</strong>
                  </div>
                </div>
              </article>
            </section>

            <section className="grid two-col">
              <article className="panel">
                <div className="panel-header">
                  <div>
                    <p className="eyebrow">Invalid Entries</p>
                    <h3>{result.invalid_entries.length}</h3>
                  </div>
                </div>
                <div className="token-list">
                  {result.invalid_entries.length > 0 ? (
                    result.invalid_entries.map((entry, index) => (
                      <span className="badge warning" key={`${entry}-${index}`}>
                        {entry === "" ? "(empty string)" : entry}
                      </span>
                    ))
                  ) : (
                    <p className="muted">No invalid entries detected.</p>
                  )}
                </div>
              </article>

              <article className="panel">
                <div className="panel-header">
                  <div>
                    <p className="eyebrow">Duplicate Edges</p>
                    <h3>{result.duplicate_edges.length}</h3>
                  </div>
                </div>
                <div className="token-list">
                  {result.duplicate_edges.length > 0 ? (
                    result.duplicate_edges.map((entry) => (
                      <span className="badge neutral" key={entry}>
                        {entry}
                      </span>
                    ))
                  ) : (
                    <p className="muted">No duplicates after first occurrence.</p>
                  )}
                </div>
              </article>
            </section>

            <section className="panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Hierarchies</p>
                  <h2>{result.hierarchies.length} groups</h2>
                </div>
              </div>
              <div className="hierarchy-grid">
                {result.hierarchies.map((hierarchy, index) => (
                  <HierarchyCard
                    key={`${hierarchy.root}-${index}`}
                    hierarchy={hierarchy}
                  />
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Raw Response</p>
                  <h2>Pretty JSON</h2>
                </div>
              </div>
              <pre className="json-block">
                {JSON.stringify(result, null, 2)}
              </pre>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
