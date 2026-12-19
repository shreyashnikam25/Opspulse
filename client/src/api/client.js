const BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

async function request(path, options = {}) {
  const config = {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  };

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, config);
  } catch {
    throw new Error("Cannot reach OpsPulse API. Make sure the backend is running on port 5000.");
  }

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && data.error) ||
      `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  getHealth: () => request("/health"),

  // Services
  getServices: () => request("/services"),
  createService: (payload) =>
    request("/services", { method: "POST", body: JSON.stringify(payload) }),
  updateService: (id, payload) =>
    request(`/services/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteService: (id) => request(`/services/${id}`, { method: "DELETE" }),

  // Incidents
  getIncidentStats: () => request("/incidents/stats"),
  getIncidents: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== "All" && String(value).trim() !== "") {
        query.set(key, String(value).trim());
      }
    });
    const qs = query.toString();
    return request(`/incidents${qs ? `?${qs}` : ""}`);
  },
  getIncidentById: (id) => request(`/incidents/${id}`),
  createIncident: (payload) =>
    request("/incidents", { method: "POST", body: JSON.stringify(payload) }),
  updateIncident: (id, payload) =>
    request(`/incidents/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  addIncidentUpdate: (id, payload) =>
    request(`/incidents/${id}/updates`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: "DELETE" }),
};