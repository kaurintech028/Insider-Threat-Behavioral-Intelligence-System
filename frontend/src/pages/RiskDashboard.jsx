import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const LEVEL_COLORS = {
  critical: { bg: "#fef2f2", text: "#b91c1c", bar: "#dc2626" },
  high: { bg: "#fff7ed", text: "#c2410c", bar: "#ea580c" },
  medium: { bg: "#fffbeb", text: "#b45309", bar: "#d97706" },
  low: { bg: "#f0fdf4", text: "#15803d", bar: "#16a34a" },
};

export default function RiskDashboard() {
  const { token } = useAuth();
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const loadScores = async () => {
    setLoading(true);
    try {
      const res = await api.get("/risk-scores", authHeader);
      setScores(res.data);
    } catch {
      setError("Failed to load risk scores");
    } finally {
      setLoading(false);
    }
  };

  const computeScores = async () => {
    setComputing(true);
    setError("");
    try {
      await api.post("/risk-scores/compute", {}, authHeader);
      await loadScores();
    } catch {
      setError("Failed to compute risk scores");
    } finally {
      setComputing(false);
    }
  };

  useEffect(() => { loadScores(); }, []);

  const filtered = filter === "all" ? scores : scores.filter((s) => s.risk_level === filter);
  const counts = {
    critical: scores.filter((s) => s.risk_level === "critical").length,
    high: scores.filter((s) => s.risk_level === "high").length,
    medium: scores.filter((s) => s.risk_level === "medium").length,
    low: scores.filter((s) => s.risk_level === "low").length,
  };
  const topRisky = [...scores].sort((a, b) => b.total_score - a.total_score).slice(0, 5);
  const maxScore = topRisky[0]?.total_score || 1;

  if (loading) return <div className="loading-screen">Loading risk scores...</div>;

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-container">
        <div className="dashboard-topbar">
          <div className="dashboard-brand">
            <div className="dashboard-brand-icon">IT</div>
            <div>
              <h1>Insider Risk Scoring</h1>
              <p>Risk scoring engine</p>
            </div>
          </div>
          <button className="btn-primary" onClick={computeScores} disabled={computing} style={{ width: "auto", padding: "10px 20px" }}>
            {computing ? "Computing..." : "Compute Risk Scores"}
          </button>
        </div>

        {error && <div className="alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        <div className="stats-grid">
          {["critical", "high", "medium", "low"].map((level) => (
            <div className="stat-card" key={level} style={{ cursor: "pointer" }} onClick={() => setFilter(level === filter ? "all" : level)}>
              <p className="stat-value" style={{ color: LEVEL_COLORS[level].bar }}>{counts[level]}</p>
              <p className="stat-label" style={{ textTransform: "capitalize" }}>{level} risk</p>
            </div>
          ))}
        </div>

        <div className="dashboard-grid" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 20 }}>
          <div className="panel-card">
            <h3>Risk distribution</h3>
            <p className="sub">By risk level across all users</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
              {["critical", "high", "medium", "low"].map((level) => (
                <div key={level} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 12, color: "#64748b", width: 60, textTransform: "capitalize" }}>{level}</span>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: "#f1f5f9", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 4, background: LEVEL_COLORS[level].bar, width: `${Math.max((counts[level] / (scores.length || 1)) * 100, 1)}%` }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 500, color: "#1e293b", width: 30, textAlign: "right" }}>{counts[level]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <h3>Top risky users</h3>
            <p className="sub">By total risk score</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
              {topRisky.map((s) => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 11, color: "#64748b", width: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.dataset_user_id}</span>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: "#f1f5f9", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 4, background: LEVEL_COLORS[s.risk_level]?.bar || "#94a3b8", width: `${(s.total_score / maxScore) * 100}%` }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 500, color: "#1e293b", width: 24, textAlign: "right" }}>{s.total_score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0 }}>User risk scores</h3>
              <p className="sub">{filtered.length} users shown</p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {["all", "critical", "high", "medium", "low"].map((level) => (
                <button key={level} onClick={() => setFilter(level)} style={{ padding: "4px 12px", borderRadius: 999, border: "0.5px solid #e2e8f0", background: filter === level ? "#4f46e5" : "white", color: filter === level ? "white" : "#64748b", fontSize: 11, cursor: "pointer", textTransform: "capitalize" }}>
                  {level}
                </button>
              ))}
            </div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <thead>
              <tr style={{ borderBottom: "0.5px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "8px 4px", fontSize: 11, color: "#94a3b8", width: "36%", fontWeight: 400 }}>User</th>
                <th style={{ padding: "8px 4px", fontSize: 11, color: "#94a3b8", width: "16%", fontWeight: 400 }}>Behavioral</th>
                <th style={{ padding: "8px 4px", fontSize: 11, color: "#94a3b8", width: "16%", fontWeight: 400 }}>Incident</th>
                <th style={{ padding: "8px 4px", fontSize: 11, color: "#94a3b8", width: "16%", fontWeight: 400 }}>Total</th>
                <th style={{ padding: "8px 4px", fontSize: 11, color: "#94a3b8", width: "16%", fontWeight: 400 }}>Level</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} style={{ borderBottom: "0.5px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 4px", fontWeight: 500, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.dataset_user_id}</td>
                  <td style={{ padding: "10px 4px", fontSize: 12 }}>{s.behavioral_score}</td>
                  <td style={{ padding: "10px 4px", fontSize: 12 }}>{s.incident_score}</td>
                  <td style={{ padding: "10px 4px", fontSize: 12, fontWeight: 500 }}>{s.total_score}</td>
                  <td style={{ padding: "10px 4px" }}>
                    <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 10, fontWeight: 500, textTransform: "capitalize", background: LEVEL_COLORS[s.risk_level]?.bg || "#f1f5f9", color: LEVEL_COLORS[s.risk_level]?.text || "#64748b" }}>
                      {s.risk_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
