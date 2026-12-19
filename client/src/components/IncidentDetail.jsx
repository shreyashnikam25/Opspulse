import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { SeverityBadge, StatusBadge, EnvBadge } from "./Badges.jsx";
import {
  ArrowLeftIcon,
  EditIcon,
  TrashIcon,
  SendIcon,
  ClockIcon,
  CheckCircleIcon,
  MailIcon,
  UserIcon,
  ServerIcon,
} from "./Icons.jsx";
import { formatDateTime, formatRelativeTime } from "../utils/format.js";

const STATUSES = ["Open", "Investigating", "Resolved"];

export function IncidentDetail({
  incidentId,
  onBack,
  onEdit,
  onMutated,
  onDeleted,
  onNotify,
  refreshKey,
}) {
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");
  const [postingNote, setPostingNote] = useState(false);

  const [resolutionDraft, setResolutionDraft] = useState("");
  const [savingResolution, setSavingResolution] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setConfirmDelete(false);

    api
      .getIncidentById(incidentId)
      .then((data) => {
        if (!active) return;
        setIncident(data);
        setResolutionDraft(data.resolutionSummary || "");
        setAuthor((prev) => prev || data.assignee || "");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load incident.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [incidentId, refreshKey]);

  const handleStatusChange = async (newStatus) => {
    if (!incident || incident.status === newStatus) return;
    setUpdatingStatus(true);
    try {
      const updated = await api.updateIncident(incident._id, {
        status: newStatus,
      });
      setIncident(updated);
      onNotify(`Status updated to ${newStatus}`, "success");
      onMutated();
    } catch (err) {
      onNotify(err.message || "Failed to update status", "error");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveResolution = async (e) => {
    e.preventDefault();
    if (!incident) return;
    setSavingResolution(true);
    try {
      const updated = await api.updateIncident(incident._id, {
        resolutionSummary: resolutionDraft.trim(),
      });
      setIncident(updated);
      onNotify("Resolution summary saved", "success");
      onMutated();
    } catch (err) {
      onNotify(err.message || "Failed to save resolution", "error");
    } finally {
      setSavingResolution(false);
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (!author.trim() || !message.trim()) {
      onNotify("Author and update message are required", "error");
      return;
    }

    setPostingNote(true);
    try {
      const updated = await api.addIncidentUpdate(incident._id, {
        author: author.trim(),
        message: message.trim(),
      });
      setIncident(updated);
      setMessage("");
      onNotify("Timeline update added", "success");
      onMutated();
    } catch (err) {
      onNotify(err.message || "Failed to add update", "error");
    } finally {
      setPostingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      await api.deleteIncident(incident._id);
      onNotify("Incident deleted", "success");
      onDeleted();
    } catch (err) {
      onNotify(err.message || "Failed to delete incident", "error");
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="detail-shell">
        <div className="glass-card skeleton-card">Loading incident details...</div>
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="detail-shell">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeftIcon size={15} /> Back to Incidents
        </button>
        <div className="glass-card alert-banner alert-error" style={{ marginTop: 16 }}>
          {error || "Incident not found."}
        </div>
      </div>
    );
  }

  const service = incident.serviceId && typeof incident.serviceId === "object"
    ? incident.serviceId
    : null;
  const sortedUpdates = [...(incident.updates || [])].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return (
    <div className="detail-shell">
      <div className="detail-topbar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeftIcon size={15} /> Back to Incidents
        </button>

        <div className="detail-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onEdit(incident)}
          >
            <EditIcon size={14} /> Edit
          </button>

          {confirmDelete ? (
            <div className="confirm-group">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleDelete}
              >
                Confirm Delete
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-ghost-danger btn-sm"
              onClick={handleDelete}
            >
              <TrashIcon size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="glass-card detail-hero">
            <div className="badge-row">
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
              {service && <EnvBadge environment={service.environment} />}
              <span className="mono-id">#{incident._id.slice(-6).toUpperCase()}</span>
            </div>

            <h1 className="detail-title">{incident.title}</h1>
            <p className="detail-description">{incident.description}</p>

            <div className="status-switcher">
              <span className="switcher-label">Workflow Status</span>
              <div className="segmented-control">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingStatus}
                    className={`seg-btn ${incident.status === st ? `seg-active seg-${st.toLowerCase()}` : ""}`}
                    onClick={() => handleStatusChange(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="glass-card detail-section">
            <div className="section-head">
              <h3>
                <CheckCircleIcon size={16} /> Resolution Summary
              </h3>
              {incident.resolvedAt && (
                <span className="muted-sm">
                  Resolved {formatDateTime(incident.resolvedAt)}
                </span>
              )}
            </div>
            <form onSubmit={handleSaveResolution} className="inline-form">
              <textarea
                rows={3}
                value={resolutionDraft}
                onChange={(e) => setResolutionDraft(e.target.value)}
                placeholder="Document root cause, hotfix, and verification once mitigated..."
                maxLength={1500}
              />
              <div className="form-right">
                <button
                  type="submit"
                  className="btn btn-secondary btn-sm"
                  disabled={savingResolution}
                >
                  {savingResolution ? "Saving..." : "Save Summary"}
                </button>
              </div>
            </form>
          </section>

          <section className="glass-card detail-section">
            <div className="section-head">
              <h3>
                <ClockIcon size={16} /> Activity Timeline ({sortedUpdates.length})
              </h3>
            </div>

            <form onSubmit={handlePostUpdate} className="note-form">
              <div className="note-form-row">
                <input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Your name"
                  maxLength={80}
                  required
                />
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Post an investigation note, mitigation update, or handoff..."
                  maxLength={1000}
                  required
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={postingNote}
                >
                  <SendIcon size={14} /> {postingNote ? "Posting..." : "Post"}
                </button>
              </div>
            </form>

            {sortedUpdates.length === 0 ? (
              <p className="muted empty-timeline">
                No timeline notes yet. Post the first update above.
              </p>
            ) : (
              <ol className="timeline">
                {sortedUpdates.map((note, idx) => (
                  <li key={note._id || `${note.createdAt}-${idx}`} className="timeline-item">
                    <span className="timeline-dot" />
                    <div className="timeline-content">
                      <div className="timeline-meta">
                        <strong>{note.author}</strong>
                        <span className="muted-sm" title={formatDateTime(note.createdAt)}>
                          {formatRelativeTime(note.createdAt)} · {formatDateTime(note.createdAt)}
                        </span>
                      </div>
                      <p>{note.message}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="detail-side">
          <div className="glass-card side-card">
            <h4>Metadata</h4>
            <dl className="meta-list">
              <div>
                <dt><UserIcon size={13} /> Assignee</dt>
                <dd>{incident.assignee || "Unassigned"}</dd>
              </div>
              <div>
                <dt><ClockIcon size={13} /> Opened</dt>
                <dd>{formatDateTime(incident.createdAt)}</dd>
              </div>
              <div>
                <dt><ClockIcon size={13} /> Updated</dt>
                <dd>{formatRelativeTime(incident.updatedAt)}</dd>
              </div>
              {incident.resolvedAt && (
                <div>
                  <dt><CheckCircleIcon size={13} /> Resolved</dt>
                  <dd>{formatDateTime(incident.resolvedAt)}</dd>
                </div>
              )}
            </dl>
          </div>

          {service && (
            <div className="glass-card side-card">
              <h4>
                <ServerIcon size={14} /> Owning Service
              </h4>
              <div className="owner-box">
                <div className="owner-title-row">
                  <strong>{service.name}</strong>
                  <EnvBadge environment={service.environment} />
                </div>
                <span className="muted-sm">{service.team} Team</span>
                <div className="owner-contact">
                  <span>{service.ownerName}</span>
                  <a href={`mailto:${service.ownerEmail}`} className="mail-link">
                    <MailIcon size={13} /> {service.ownerEmail}
                  </a>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}