import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client.js";
import {
  ActivityIcon,
  PlusIcon,
  SearchIcon,
  ServerIcon,
  RefreshIcon,
  AlertIcon,
  CheckCircleIcon,
  ClockIcon,
  RotateCcwIcon,
  InboxIcon,
} from "./components/Icons.jsx";
import { SeverityBadge, StatusBadge } from "./components/Badges.jsx";
import { IncidentModal } from "./components/IncidentModal.jsx";
import { ServiceModal } from "./components/ServiceModal.jsx";
import { IncidentDetail } from "./components/IncidentDetail.jsx";
import { ServicesView } from "./components/ServicesView.jsx";
import { formatRelativeTime } from "./utils/format.js";

function parseHash() {
  const hash = window.location.hash || "#/";
  const incidentMatch = hash.match(/^#\/incidents\/([a-fA-F0-9]+)$/);
  if (incidentMatch) return { view: "detail", incidentId: incidentMatch[1] };
  if (hash === "#/services") return { view: "services", incidentId: null };
  return { view: "incidents", incidentId: null };
}

const DEFAULT_FILTERS = {
  search: "",
  status: "All",
  severity: "All",
  serviceId: "All",
  sort: "newest",
};

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [health, setHealth] = useState({ status: "checking", db: "checking" });
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    p1Active: 0,
  });
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingServices, setLoadingServices] = useState(true);
  const [listError, setListError] = useState("");
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);

  // Modals
  const [incidentModal, setIncidentModal] = useState({ open: false, item: null });
  const [serviceModal, setServiceModal] = useState({ open: false, item: null });

  // Toast notifications
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((text, type = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((hash) => {
    window.location.hash = hash;
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const loadMeta = useCallback(async () => {
    try {
      const [h, st, svc] = await Promise.all([
        api.getHealth(),
        api.getIncidentStats(),
        api.getServices(),
      ]);
      setHealth(h);
      setStats(st);
      setServices(svc);
    } catch {
      setHealth({ status: "offline", db: "disconnected" });
    } finally {
      setLoadingServices(false);
    }
  }, []);

  const loadIncidents = useCallback(async () => {
    setLoadingList(true);
    setListError("");
    try {
      const data = await api.getIncidents({
        status: filters.status,
        severity: filters.severity,
        serviceId: filters.serviceId,
        search: debouncedSearch,
        sort: filters.sort,
      });
      setIncidents(data);
    } catch (err) {
      setListError(err.message || "Failed to load incidents.");
    } finally {
      setLoadingList(false);
    }
  }, [filters.status, filters.severity, filters.serviceId, filters.sort, debouncedSearch]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const refreshAll = useCallback(() => {
    loadMeta();
    loadIncidents();
    setDetailRefreshKey((k) => k + 1);
  }, [loadMeta, loadIncidents]);

  const handleSaveIncident = async (payload) => {
    if (incidentModal.item) {
      await api.updateIncident(incidentModal.item._id, payload);
      notify("Incident updated", "success");
    } else {
      await api.createIncident(payload);
      notify("Incident created", "success");
    }
    refreshAll();
  };

  const handleSaveService = async (payload) => {
    if (serviceModal.item) {
      await api.updateService(serviceModal.item._id, payload);
      notify("Service updated", "success");
    } else {
      await api.createService(payload);
      notify("Service registered", "success");
    }
    refreshAll();
  };

  const handleDeleteService = async (service) => {
    try {
      await api.deleteService(service._id);
      notify(`Deleted "${service.name}"`, "success");
      refreshAll();
    } catch (err) {
      notify(err.message || "Could not delete service", "error");
    }
  };

  const applyKpiFilter = (patch) => {
    navigate("#/");
    setFilters({ ...DEFAULT_FILTERS, ...patch });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "All" ||
    filters.severity !== "All" ||
    filters.serviceId !== "All" ||
    filters.sort !== "newest";

  const isOnline = health.status === "ok" && health.db === "connected";

  return (
    <div className="app-shell">
      <div className="ambient-glow glow-a" />
      <div className="ambient-glow glow-b" />

      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => navigate("#/")}
          >
            <span className="brand-mark">
              <ActivityIcon size={17} />
            </span>
            <span className="brand-text">
              <strong>OpsPulse</strong>
              <small>Incident & Ownership</small>
            </span>
          </button>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-tab ${route.view === "incidents" || route.view === "detail" ? "active" : ""}`}
              onClick={() => navigate("#/")}
            >
              <AlertIcon size={15} /> Incidents
              <span className="tab-count">{stats.total}</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${route.view === "services" ? "active" : ""}`}
              onClick={() => navigate("#/services")}
            >
              <ServerIcon size={15} /> Services
              <span className="tab-count">{services.length}</span>
            </button>
          </nav>

          <div className="topbar-right">
            <span
              className={`api-pill ${isOnline ? "api-online" : health.status === "checking" ? "api-checking" : "api-offline"}`}
              title={`API: ${health.status} · DB: ${health.db}`}
            >
              <span className="pulse-dot" />
              {isOnline ? "API Live" : health.status === "checking" ? "Connecting" : "API Offline"}
            </span>

            <button
              type="button"
              className="icon-btn"
              onClick={refreshAll}
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshIcon size={15} />
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIncidentModal({ open: true, item: null })}
            >
              <PlusIcon size={15} /> New Incident
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {route.view === "detail" ? (
          <IncidentDetail
            incidentId={route.incidentId}
            refreshKey={detailRefreshKey}
            onBack={() => navigate("#/")}
            onEdit={(inc) => setIncidentModal({ open: true, item: inc })}
            onMutated={refreshAll}
            onDeleted={() => {
              refreshAll();
              navigate("#/");
            }}
            onNotify={notify}
          />
        ) : route.view === "services" ? (
          <ServicesView
            services={services}
            loading={loadingServices}
            onAdd={() => setServiceModal({ open: true, item: null })}
            onEdit={(svc) => setServiceModal({ open: true, item: svc })}
            onDelete={handleDeleteService}
            onViewIncidents={(serviceId) => applyKpiFilter({ serviceId })}
          />
        ) : (
          <>
            <section className="kpi-grid" aria-label="Incident summary metrics">
              <button
                type="button"
                className={`glass-card kpi-card ${!hasActiveFilters ? "kpi-selected" : ""}`}
                onClick={() => applyKpiFilter({})}
              >
                <span className="kpi-label">Total Incidents</span>
                <strong className="kpi-value">{stats.total}</strong>
                <span className="kpi-sub">Across {services.length} services</span>
              </button>

              <button
                type="button"
                className={`glass-card kpi-card kpi-p1 ${filters.severity === "P1" ? "kpi-selected" : ""}`}
                onClick={() => applyKpiFilter({ severity: "P1" })}
              >
                <span className="kpi-label">
                  <AlertIcon size={14} /> Active P1
                </span>
                <strong className="kpi-value text-red">{stats.p1Active}</strong>
                <span className="kpi-sub">Unresolved critical</span>
              </button>

              <button
                type="button"
                className={`glass-card kpi-card ${filters.status === "Open" ? "kpi-selected" : ""}`}
                onClick={() => applyKpiFilter({ status: "Open" })}
              >
                <span className="kpi-label">
                  <ClockIcon size={14} /> Open
                </span>
                <strong className="kpi-value text-sky">{stats.open}</strong>
                <span className="kpi-sub">Awaiting triage</span>
              </button>

              <button
                type="button"
                className={`glass-card kpi-card ${filters.status === "Investigating" ? "kpi-selected" : ""}`}
                onClick={() => applyKpiFilter({ status: "Investigating" })}
              >
                <span className="kpi-label">Investigating</span>
                <strong className="kpi-value text-amber">{stats.investigating}</strong>
                <span className="kpi-sub">Actively mitigating</span>
              </button>

              <button
                type="button"
                className={`glass-card kpi-card ${filters.status === "Resolved" ? "kpi-selected" : ""}`}
                onClick={() => applyKpiFilter({ status: "Resolved" })}
              >
                <span className="kpi-label">
                  <CheckCircleIcon size={14} /> Resolved
                </span>
                <strong className="kpi-value text-emerald">{stats.resolved}</strong>
                <span className="kpi-sub">Closed incidents</span>
              </button>
            </section>

            <section className="glass-card filter-bar">
              <div className="search-wrap">
                <SearchIcon size={15} className="search-icon" />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, search: e.target.value }))
                  }
                  placeholder="Search title, description, or assignee..."
                  aria-label="Search incidents"
                />
              </div>

              <div className="filter-selects">
                <select
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, status: e.target.value }))
                  }
                  aria-label="Filter by status"
                >
                  <option value="All">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>

                <select
                  value={filters.severity}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, severity: e.target.value }))
                  }
                  aria-label="Filter by severity"
                >
                  <option value="All">All Severities</option>
                  <option value="P1">P1 · Critical</option>
                  <option value="P2">P2 · High</option>
                  <option value="P3">P3 · Minor</option>
                </select>

                <select
                  value={filters.serviceId}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, serviceId: e.target.value }))
                  }
                  aria-label="Filter by service"
                >
                  <option value="All">All Services</option>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.sort}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, sort: e.target.value }))
                  }
                  aria-label="Sort incidents"
                >
                  <option value="newest">Newest First</option>
                  <option value="severity">Highest Severity</option>
                  <option value="oldest">Oldest First</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                  >
                    <RotateCcwIcon size={14} /> Reset
                  </button>
                )}
              </div>
            </section>

            <section className="glass-card table-card">
              {listError ? (
                <div className="empty-state">
                  <AlertIcon size={24} className="text-red" />
                  <h3>Failed to load incidents</h3>
                  <p className="muted">{listError}</p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={refreshAll}>
                    Retry
                  </button>
                </div>
              ) : loadingList ? (
                <div className="skeleton-card">Loading incidents...</div>
              ) : incidents.length === 0 ? (
                <div className="empty-state">
                  <InboxIcon size={28} className="muted" />
                  <h3>No matching incidents</h3>
                  <p className="muted">
                    {hasActiveFilters
                      ? "Try adjusting or resetting your active filters."
                      : "Everything is quiet. Log a new incident when something breaks."}
                  </p>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                    >
                      Clear Filters
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setIncidentModal({ open: true, item: null })}
                    >
                      <PlusIcon size={14} /> New Incident
                    </button>
                  )}
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="incidents-table">
                    <thead>
                      <tr>
                        <th>Incident</th>
                        <th>Service</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th>Assignee</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {incidents.map((inc) => {
                        const svc =
                          inc.serviceId && typeof inc.serviceId === "object"
                            ? inc.serviceId
                            : null;
                        return (
                          <tr
                            key={inc._id}
                            onClick={() => navigate(`#/incidents/${inc._id}`)}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                navigate(`#/incidents/${inc._id}`);
                              }
                            }}
                          >
                            <td className="col-title">
                              <div className="row-title">{inc.title}</div>
                              <div className="row-sub">
                                #{inc._id.slice(-6).toUpperCase()}
                                {inc.updates?.length > 0 &&
                                  ` · ${inc.updates.length} note${inc.updates.length === 1 ? "" : "s"}`}
                              </div>
                            </td>
                            <td>
                              <div className="row-service">{svc?.name || "—"}</div>
                              <div className="row-sub">{svc?.team || ""}</div>
                            </td>
                            <td>
                              <SeverityBadge severity={inc.severity} />
                            </td>
                            <td>
                              <StatusBadge status={inc.status} />
                            </td>
                            <td className="col-assignee">
                              {inc.assignee || "Unassigned"}
                            </td>
                            <td className="col-time">
                              {formatRelativeTime(inc.updatedAt || inc.createdAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <IncidentModal
        isOpen={incidentModal.open}
        initialIncident={incidentModal.item}
        services={services}
        onClose={() => setIncidentModal({ open: false, item: null })}
        onSubmit={handleSaveIncident}
      />

      <ServiceModal
        isOpen={serviceModal.open}
        initialService={serviceModal.item}
        onClose={() => setServiceModal({ open: false, item: null })}
        onSubmit={handleSaveService}
      />

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}