import { useEffect, useState } from "react";
import { XIcon } from "./Icons.jsx";

export function IncidentModal({
  isOpen,
  initialIncident,
  services,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialIncident);
  const [form, setForm] = useState({
    title: "",
    serviceId: "",
    severity: "P2",
    status: "Open",
    assignee: "",
    description: "",
    resolutionSummary: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialIncident) {
      setForm({
        title: initialIncident.title || "",
        serviceId:
          typeof initialIncident.serviceId === "object"
            ? initialIncident.serviceId?._id || ""
            : initialIncident.serviceId || "",
        severity: initialIncident.severity || "P2",
        status: initialIncident.status || "Open",
        assignee: initialIncident.assignee || "",
        description: initialIncident.description || "",
        resolutionSummary: initialIncident.resolutionSummary || "",
      });
    } else {
      setForm({
        title: "",
        serviceId: services[0]?._id || "",
        severity: "P2",
        status: "Open",
        assignee: "",
        description: "",
        resolutionSummary: "",
      });
    }
    setError("");
  }, [isOpen, initialIncident, services]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 5) {
      setError("Title must be at least 5 characters.");
      return;
    }
    if (!form.serviceId) {
      setError("Select an affected service.");
      return;
    }
    if (!form.description.trim()) {
      setError("Description is required.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        serviceId: form.serviceId,
        severity: form.severity,
        status: form.status,
        assignee: form.assignee.trim() || "Unassigned",
        description: form.description.trim(),
        resolutionSummary: form.resolutionSummary.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || "Could not save incident.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{isEditing ? "Edit Incident" : "Report New Incident"}</h2>
            <p className="muted">
              {isEditing
                ? "Update severity, ownership, status, or resolution details."
                : "Log a live service disruption and route it to an owner."}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="alert-banner alert-error">{error}</div>}
          {services.length === 0 && (
            <div className="alert-banner alert-warn">
              No services found. Add a service in the Services tab first.
            </div>
          )}

          <div className="field">
            <label htmlFor="inc-title">Title</label>
            <input
              id="inc-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Checkout API returning 502 on UPI redirects"
              maxLength={150}
              required
              autoFocus
            />
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="inc-service">Affected Service</label>
              <select
                id="inc-service"
                name="serviceId"
                value={form.serviceId}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Select service...
                </option>
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.team} · {s.environment.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="inc-assignee">Assignee</label>
              <input
                id="inc-assignee"
                name="assignee"
                value={form.assignee}
                onChange={handleChange}
                placeholder="Unassigned"
                maxLength={80}
              />
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="inc-severity">Severity</label>
              <select
                id="inc-severity"
                name="severity"
                value={form.severity}
                onChange={handleChange}
              >
                <option value="P1">P1 — Critical outage</option>
                <option value="P2">P2 — Degraded service</option>
                <option value="P3">P3 — Minor / cosmetic</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="inc-status">Status</label>
              <select
                id="inc-status"
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="Open">Open</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="inc-description">Description</label>
            <textarea
              id="inc-description"
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Symptoms, affected endpoints, error rates, and initial observations..."
              maxLength={2000}
              required
            />
          </div>

          {(form.status === "Resolved" || form.resolutionSummary) && (
            <div className="field">
              <label htmlFor="inc-resolution">Resolution Summary</label>
              <textarea
                id="inc-resolution"
                name="resolutionSummary"
                rows={3}
                value={form.resolutionSummary}
                onChange={handleChange}
                placeholder="Root cause, fix deployed, and verification steps..."
                maxLength={1500}
              />
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || services.length === 0}
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Incident"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}