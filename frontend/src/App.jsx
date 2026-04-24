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
    <article className="result-card">
      <div className="card-head">
        <div>
          <p className="section-label">Hierarchy</p>
          <h3>{hierarchy.root}</h3>
        </div>
        <span className={`status-chip ${isCycle ? "danger" : "success"}`}>
          {isCycle ? "Cycle detected" : `Depth ${hierarchy.depth}`}
        </span>
      </div>

      {isCycle ? (
        <p className="subtle-text">This group contains a cycle, so no tree is shown.</p>
      ) : (
        <div className="tree-frame">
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
      <header className="topbar">
        <div className="topbar-title">Hierarchy Viewer</div>
        <nav className="topbar-nav">
          <span className="nav-link active">Dashboard</span>
          <span className="nav-link">Documentation</span>
          <span className="icon-badge">?</span>
          <span className="icon-badge">⚙</span>
          <span className="icon-badge">A</span>
        </nav>
      </header>

      <aside className="sidebar">
        <p className="sidebar-label">Navigation</p>
        <div className="sidebar-link active">Overview</div>
        <div className="sidebar-link">Hierarchy Tree</div>
        <div className="sidebar-link">Raw JSON</div>
        <div className="sidebar-link">Export Logs</div>
      </aside>

      <main className="dashboard">
        <section className="hero-row">
          <div>
            <h1>BFHL Hierarchy Viewer</h1>
            <p className="subtle-text">
              Enter edge data, connect the UI to your backend, and inspect the
              returned trees, cycles, duplicates, and summary values.
            </p>
          </div>

          {result ? (
            <div className="identity-compact">
              <div className="identity-icon">ID</div>
              <div>
                <p className="section-label">Academic ID</p>
                <strong>{result.user_id}</strong>
              </div>
            </div>
          ) : null}
        </section>

        <div className="content-grid">
          <div className="left-column">
            <section className="config-card">
              <div className="config-body">
                <h2>Configuration</h2>

                <form onSubmit={handleSubmit} className="form-layout">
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
                      rows={10}
                      placeholder="A->B, A->C, B->D"
                    />
                  </label>

                  <div className="config-footer">
                    <div className="parsed-box">
                      <span className="parsed-icon">#</span>
                      <span>{edges.length} parsed items</span>
                    </div>
                    <button type="submit" disabled={loading}>
                      {loading ? "Processing..." : "Submit"}
                    </button>
                  </div>
                </form>
              </div>
            </section>

            {result ? (
              <section className="metrics-grid">
                <article className="metric-card">
                  <p className="section-label">Valid Trees</p>
                  <strong>{result.summary.total_trees}</strong>
                </article>
                <article className="metric-card">
                  <p className="section-label">Cycles</p>
                  <strong>{result.summary.total_cycles}</strong>
                </article>
                <article className="metric-card alert">
                  <p className="section-label">Largest Root</p>
                  <strong>{result.summary.largest_tree_root || "-"}</strong>
                </article>
                <article className="metric-card">
                  <p className="section-label">Groups</p>
                  <strong>{result.hierarchies.length}</strong>
                </article>
              </section>
            ) : null}

            {result ? (
              <section className="info-card">
                <div className="card-head">
                  <div>
                    <p className="section-label">Identity</p>
                    <h3>Response Details</h3>
                  </div>
                </div>
                <div className="identity-grid">
                  <div>
                    <span className="data-label">User ID</span>
                    <strong>{result.user_id}</strong>
                  </div>
                  <div>
                    <span className="data-label">Email</span>
                    <strong>{result.email_id}</strong>
                  </div>
                  <div>
                    <span className="data-label">Roll Number</span>
                    <strong>{result.college_roll_number}</strong>
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          <div className="right-column">
            {error ? (
              <section className="error-card">
                <h2>Request Error</h2>
                <p>{error}</p>
              </section>
            ) : null}

            {result ? (
              <>
                <section className="info-card">
                  <div className="card-head">
                    <div>
                      <p className="section-label">Visual Hierarchy</p>
                      <h2>Hierarchy Groups</h2>
                    </div>
                  </div>
                  <div className="hierarchy-list">
                    {result.hierarchies.map((hierarchy, index) => (
                      <HierarchyCard
                        key={`${hierarchy.root}-${index}`}
                        hierarchy={hierarchy}
                      />
                    ))}
                  </div>
                </section>

                <div className="split-grid">
                  <section className="list-card">
                    <div className="list-card-header">
                      <span className="list-icon danger">!</span>
                      <span>Invalid Entries</span>
                    </div>
                    <div className="list-body">
                      {result.invalid_entries.length > 0 ? (
                        result.invalid_entries.map((entry, index) => (
                          <div className="list-row" key={`${entry}-${index}`}>
                            {entry === "" ? "(empty string)" : entry}
                          </div>
                        ))
                      ) : (
                        <div className="empty-row">No invalid entries detected.</div>
                      )}
                    </div>
                  </section>

                  <section className="list-card">
                    <div className="list-card-header">
                      <span className="list-icon neutral">=</span>
                      <span>Duplicate Edges</span>
                    </div>
                    <div className="list-body">
                      {result.duplicate_edges.length > 0 ? (
                        result.duplicate_edges.map((entry) => (
                          <div className="list-row" key={entry}>
                            {entry}
                          </div>
                        ))
                      ) : (
                        <div className="empty-row">
                          No duplicates after first occurrence.
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <section className="json-card">
                  <div className="json-header">
                    <h2>Raw JSON Response</h2>
                  </div>
                  <pre className="json-block">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </section>
              </>
            ) : (
              <section className="placeholder-card">
                <h2>No Response Yet</h2>
                <p className="subtle-text">
                  Enter your backend URL and edge data, then submit the form to
                  view the processed response here.
                </p>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
