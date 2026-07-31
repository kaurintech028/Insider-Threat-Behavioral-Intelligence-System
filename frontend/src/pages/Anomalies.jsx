import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const COLORS = ["#4f46e5", "#e2e8f0"];

export default function Anomalies() {
  const { token } = useAuth();
  const [anomalies, setAnomalies] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const loadData = async () => {
    setLoading(true);
    try {
      const [anomRes, summaryRes] = await Promise.all([
        api.get("/analytics/anomalies", authHeader),
        api.get("/analytics/summary", authHeader),
      ]);
      setAnomalies(anomRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      setError("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    const headers = [
      "User",
      "Total Events",
      "Unique PCs",
      "Avg Login Hour",
      "Logons",
    ];
    const rows = anomalies.map((a) => [
      a.dataset_user_id,
      a.total_events,
      a.unique_pcs,
      a.avg_login_hour,
      a.logons,
    ]);
    const csvContent = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "anomaly_report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = async () => {
    try {
      const response = await api.get("/analytics/report/pdf", {
        ...authHeader,
        responseType: "blob",
      });
      const url = URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "anomaly_report.pdf";
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to download PDF report");
    }
  };

  const runAnalysis = async () => {
    setRunning(true);
    setError("");
    try {
      await api.post("/analytics/run", {}, authHeader);
      await loadData();
    } catch (err) {
      setError("Failed to run analysis");
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading)
    return <div className="loading-screen">Loading analytics...</div>;

  const pieData = summary
    ? [
        { name: "Normal", value: summary.normal_count },
        { name: "Anomalous", value: summary.anomalous_count },
      ]
    : [];

  const barData = summary?.top_risky_users || [];

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-container">
        <div className="dashboard-topbar">
          <div className="dashboard-brand">
            <div className="dashboard-brand-icon">IT</div>
            <div>
              <h1>Anomaly Detection</h1>
              <p>Behavioral Profiling &amp; Risk Scoring</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              className="btn-primary"
              onClick={runAnalysis}
              disabled={running}
              style={{ width: "auto", padding: "10px 20px" }}
            >
              {running ? "Running..." : "Run Analysis"}
            </button>
            <button
              className="btn-secondary"
              onClick={downloadCSV}
              style={{ width: "auto", padding: "10px 20px" }}
            >
              Download CSV
            </button>
            <button
              className="btn-secondary"
              onClick={downloadPDF}
              style={{ width: "auto", padding: "10px 20px" }}
            >
              Download PDF
            </button>
          </div>
        </div>

        {error && (
          <div className="alert-error" style={{ marginBottom: 20 }}>
            {error}
          </div>
        )}

        {summary && (
          <>
            {/* Stat cards */}
            <div className="stats-grid">
              <div className="stat-card">
                <p className="stat-value">{summary.total_users}</p>
                <p className="stat-label">Total Users Analyzed</p>
              </div>
              <div className="stat-card">
                <p className="stat-value" style={{ color: "#dc2626" }}>
                  {summary.anomalous_count}
                </p>
                <p className="stat-label">Anomalous Users</p>
              </div>
              <div className="stat-card">
                <p className="stat-value" style={{ color: "#16a34a" }}>
                  {summary.normal_count}
                </p>
                <p className="stat-label">Normal Users</p>
              </div>
            </div>

            {/* Charts row */}
            <div
              className="dashboard-grid"
              style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 20 }}
            >
              <div className="panel-card">
                <h3>Risk Distribution</h3>
                <p className="sub">Normal vs Anomalous users</p>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="panel-card">
                <h3>Top Risky Users</h3>
                <p className="sub">By number of unique devices used</p>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={barData}
                    layout="vertical"
                    margin={{ left: 20 }}
                  >
                    <XAxis type="number" />
                    <YAxis
                      dataKey="user"
                      type="category"
                      tick={{ fontSize: 11 }}
                      width={110}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="unique_pcs"
                      fill="#4f46e5"
                      radius={[0, 4, 4, 0]}
                    >
                      {barData.map((entry, index) => (
                        <text key={index} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {/* Table */}
        <div className="panel-card">
          <h3>Flagged Anomalous Users</h3>
          <p className="sub">
            {anomalies.length} users flagged based on login behavior
          </p>

          {anomalies.length === 0 ? (
            <div className="empty-note">
              No anomalies found yet. Click "Run Analysis" to process the
              dataset.
            </div>
          ) : (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginTop: 16,
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: "2px solid #e2e8f0",
                    textAlign: "left",
                  }}
                >
                  <th
                    style={{
                      padding: "8px 4px",
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    User
                  </th>
                  <th
                    style={{
                      padding: "8px 4px",
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    Total Events
                  </th>
                  <th
                    style={{
                      padding: "8px 4px",
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    Unique PCs
                  </th>
                  <th
                    style={{
                      padding: "8px 4px",
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    Avg Login Hour
                  </th>
                  <th
                    style={{
                      padding: "8px 4px",
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    Logons
                  </th>
                </tr>
              </thead>
              <tbody>
                {anomalies.map((a) => (
                  <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td
                      style={{
                        padding: "10px 4px",
                        fontWeight: 600,
                        fontSize: 13,
                      }}
                    >
                      {a.dataset_user_id}
                    </td>
                    <td style={{ padding: "10px 4px", fontSize: 13 }}>
                      {a.total_events}
                    </td>
                    <td
                      style={{
                        padding: "10px 4px",
                        fontSize: 13,
                        color: a.unique_pcs > 50 ? "#dc2626" : "#1e293b",
                        fontWeight: a.unique_pcs > 50 ? 700 : 400,
                      }}
                    >
                      {a.unique_pcs}
                    </td>
                    <td style={{ padding: "10px 4px", fontSize: 13 }}>
                      {a.avg_login_hour}
                    </td>
                    <td style={{ padding: "10px 4px", fontSize: 13 }}>
                      {a.logons}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
