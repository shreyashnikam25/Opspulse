import { useState } from "react";
import { EnvBadge } from "./Badges.jsx";
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  MailIcon,
  UsersIcon,
  ArrowRightIcon,
  AlertIcon,
  CheckCircleIcon,
} from "./Icons.jsx";

export function ServicesView({
  services,
  loading,
  onAdd,
  onEdit,
  onDelete,
  onViewIncidents,
}) {
  const [confirmId, setConfirmId] = useState(null);

  const handleDeleteClick = async (service) => {
    if (confirmId !== service._id) {
      setConfirmId(service._id);
      return;
    }
    setConfirmId(null);
    await onDelete(service);
  };

  return (
    <section className="services-section">
      <div className="section-banner">
        <div>
          <h2>Service Ownership Directory</h2>
          <p className="muted">
            Clear escalation contacts, environments, and live incident load across {services.length} services.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onAdd}>
          <PlusIcon size={16} /> Add Service
        </button>
      </div>

      {loading ? (
        <div className="glass-card skeleton-card">Loading services...</div>
      ) : services.length === 0 ? (
        <div className="glass-card empty-state">
          <h3>No services registered</h3>
          <p className="muted">Create your first service to start tracking incident ownership.</p>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            <PlusIcon size={16} /> Add Service
          </button>
        </div>
      ) : (
        <div className="services-grid">
          {services.map((service) => {
            const hasOpen = service.openIncidents > 0;
            const isConfirming = confirmId === service._id;

            return (
              <article key={service._id} className="glass-card service-card">
                <div className="service-card-top">
                  <div>
                    <div className="service-title-row">
                      <h3>{service.name}</h3>
                      <EnvBadge environment={service.environment} />
                    </div>
                    <span className="team-tag">
                      <UsersIcon size={13} /> {service.team}
                    </span>
                  </div>

                  <span
                    className={`health-pill ${hasOpen ? "health-degraded" : "health-healthy"}`}
                  >
                    {hasOpen ? (
                      <>
                        <AlertIcon size={12} /> {service.openIncidents} active
                      </>
                    ) : (
                      <>
                        <CheckCircleIcon size={12} /> Healthy
                      </>
                    )}
                  </span>
                </div>

                <p className="service-desc">
                  {service.description || "No service description provided."}
                </p>

                <div className="service-owner">
                  <span className="owner-name">{service.ownerName}</span>
                  <a href={`mailto:${service.ownerEmail}`} className="mail-link">
                    <MailIcon size={13} /> {service.ownerEmail}
                  </a>
                </div>

                <div className="service-card-footer">
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => onViewIncidents(service._id)}
                  >
                    {service.totalIncidents || 0} incident
                    {service.totalIncidents === 1 ? "" : "s"}
                    <ArrowRightIcon size={13} />
                  </button>

                  <div className="card-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEdit(service)}
                      title="Edit service"
                      aria-label={`Edit ${service.name}`}
                    >
                      <EditIcon size={15} />
                    </button>

                    {isConfirming ? (
                      <div className="confirm-inline">
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => handleDeleteClick(service)}
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => setConfirmId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => handleDeleteClick(service)}
                        title="Delete service"
                        aria-label={`Delete ${service.name}`}
                      >
                        <TrashIcon size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}