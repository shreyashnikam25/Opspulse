import { useEffect, useState } from "react";
import { XIcon } from "./Icons.jsx";

export function ServiceModal({ isOpen, initialService, onClose, onSubmit }) {
  const isEditing = Boolean(initialService);
  const [form, setForm] = useState({
    name: "",
    team: "",
    ownerName: "",
    ownerEmail: "",
    environment: "prod",
    description: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialService) {
      setForm({
        name: initialService.name || "",
        team: initialService.team || "",
        ownerName: initialService.ownerName || "",
        ownerEmail: initialService.ownerEmail || "",
        environment: initialService.environment || "prod",
        description: initialService.description || "",
      });
    } else {
      setForm({
        name: "",
        team: "",
        ownerName: "",
        ownerEmail: "",
        environment: "prod",
        description: "",
      });
    }
    setError("");
  }, [isOpen, initialService]);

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

    if (form.name.trim().length < 2) {
      setError("Service name must be at least 2 characters.");
      return;
    }
    if (!form.team.trim() || !form.ownerName.trim() || !form.ownerEmail.trim()) {
      setError("Team, owner name, and owner email are required.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        team: form.team.trim(),
        ownerName: form.ownerName.trim(),
        ownerEmail: form.ownerEmail.trim(),
        environment: form.environment,
        description: form.description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || "Could not save service.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{isEditing ? "Edit Service" : "Register Service"}</h2>
            <p className="muted">Define ownership and environment metadata for escalation.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="alert-banner alert-error">{error}</div>}

          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="svc-name">Service Name</label>
              <input
                id="svc-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g., Billing Gateway"
                maxLength={80}
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="svc-env">Environment</label>
              <select
                id="svc-env"
                name="environment"
                value={form.environment}
                onChange={handleChange}
              >
                <option value="prod">Production (prod)</option>
                <option value="staging">Staging (staging)</option>
                <option value="dev">Development (dev)</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="svc-team">Owning Team</label>
            <input
              id="svc-team"
              name="team"
              value={form.team}
              onChange={handleChange}
              placeholder="e.g., Platform Reliability"
              maxLength={60}
              required
            />
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="svc-owner-name">Primary Owner</label>
              <input
                id="svc-owner-name"
                name="ownerName"
                value={form.ownerName}
                onChange={handleChange}
                placeholder="e.g., Priya Deshmukh"
                maxLength={80}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="svc-owner-email">Owner Email</label>
              <input
                id="svc-owner-email"
                name="ownerEmail"
                type="email"
                value={form.ownerEmail}
                onChange={handleChange}
                placeholder="priya.d@opspulse.dev"
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="svc-desc">Description</label>
            <textarea
              id="svc-desc"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="What this service handles and its critical dependencies..."
              maxLength={300}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Service"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}