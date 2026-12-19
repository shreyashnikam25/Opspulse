export function SeverityBadge({ severity }) {
  const key = (severity || "P2").toLowerCase();
  const label =
    severity === "P1"
      ? "P1 · Critical"
      : severity === "P2"
        ? "P2 · High"
        : "P3 · Minor";
  return (
    <span className={`badge badge-sev-${key}`}>
      <span className="badge-dot" />
      {label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const key = (status || "Open").toLowerCase();
  return <span className={`badge badge-status-${key}`}>{status}</span>;
}

export function EnvBadge({ environment }) {
  const key = (environment || "prod").toLowerCase();
  return <span className={`badge badge-env-${key}`}>{key.toUpperCase()}</span>;
}