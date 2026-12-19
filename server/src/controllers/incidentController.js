import mongoose from "mongoose";
import Incident from "../models/Incident.js";
import Service from "../models/Service.js";
import { AppError } from "../middleware/errorHandler.js";

const SERVICE_FIELDS = "name team ownerName ownerEmail environment";
const ALLOWED_STATUSES = ["Open", "Investigating", "Resolved"];
const ALLOWED_SEVERITIES = ["P1", "P2", "P3"];
const ALLOWED_UPDATE_FIELDS = [
  "title",
  "description",
  "serviceId",
  "severity",
  "status",
  "assignee",
  "resolutionSummary",
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertServiceExists = async (serviceId) => {
  if (!mongoose.isValidObjectId(serviceId)) {
    throw new AppError(400, "Invalid service ID");
  }
  const exists = await Service.exists({ _id: serviceId });
  if (!exists) {
    throw new AppError(404, "Referenced service does not exist");
  }
};

export const getIncidentStats = async (req, res) => {
  const [total, open, investigating, resolved, p1Active] = await Promise.all([
    Incident.countDocuments(),
    Incident.countDocuments({ status: "Open" }),
    Incident.countDocuments({ status: "Investigating" }),
    Incident.countDocuments({ status: "Resolved" }),
    Incident.countDocuments({ severity: "P1", status: { $ne: "Resolved" } }),
  ]);

  res.json({ total, open, investigating, resolved, p1Active });
};

export const getIncidents = async (req, res) => {
  const { status, severity, serviceId, search, sort } = req.query;
  const filter = {};

  if (status && status !== "All") {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError(400, `Invalid status filter: ${status}`);
    }
    filter.status = status;
  }

  if (severity && severity !== "All") {
    if (!ALLOWED_SEVERITIES.includes(severity)) {
      throw new AppError(400, `Invalid severity filter: ${severity}`);
    }
    filter.severity = severity;
  }

  if (serviceId && serviceId !== "All") {
    if (!mongoose.isValidObjectId(serviceId)) {
      throw new AppError(400, "Invalid serviceId filter");
    }
    filter.serviceId = serviceId;
  }

  if (typeof search === "string" && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [
      { title: pattern },
      { description: pattern },
      { assignee: pattern },
    ];
  }

  let sortOrder = { createdAt: -1 };
  if (sort === "oldest") {
    sortOrder = { createdAt: 1 };
  } else if (sort === "severity") {
    // "P1" < "P2" < "P3" lexicographically
    sortOrder = { severity: 1, createdAt: -1 };
  }

  const incidents = await Incident.find(filter)
    .populate("serviceId", SERVICE_FIELDS)
    .sort(sortOrder);

  res.json(incidents);
};

export const getIncidentById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid incident ID");
  }

  const incident = await Incident.findById(id).populate(
    "serviceId",
    SERVICE_FIELDS
  );
  if (!incident) {
    throw new AppError(404, "Incident not found");
  }

  res.json(incident);
};

export const createIncident = async (req, res) => {
  const body = req.body || {};
  await assertServiceExists(body.serviceId);

  const payload = {
    title: body.title,
    description: body.description,
    serviceId: body.serviceId,
    severity: body.severity,
    status: body.status,
    assignee: body.assignee,
    resolutionSummary: body.resolutionSummary,
    resolvedAt: body.status === "Resolved" ? new Date() : null,
  };

  // Drop undefined keys so Mongoose schema defaults apply cleanly
  for (const key of Object.keys(payload)) {
    if (payload[key] === undefined) delete payload[key];
  }

  const incident = await Incident.create(payload);
  await incident.populate("serviceId", SERVICE_FIELDS);
  res.status(201).json(incident);
};

export const updateIncident = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid incident ID");
  }

  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, "Incident not found");
  }

  const body = req.body || {};
  if (body.serviceId !== undefined) {
    await assertServiceExists(body.serviceId);
  }

  const previousStatus = incident.status;
  for (const field of ALLOWED_UPDATE_FIELDS) {
    if (body[field] !== undefined) incident[field] = body[field];
  }

  // Track resolution timestamps automatically on status transitions
  if (incident.status === "Resolved" && previousStatus !== "Resolved") {
    incident.resolvedAt = new Date();
  } else if (incident.status !== "Resolved" && previousStatus === "Resolved") {
    incident.resolvedAt = null;
  }

  await incident.save();
  await incident.populate("serviceId", SERVICE_FIELDS);
  res.json(incident);
};

export const addIncidentUpdate = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid incident ID");
  }

  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, "Incident not found");
  }

  const body = req.body || {};
  incident.updates.push({
    author: body.author,
    message: body.message,
  });

  await incident.save();
  await incident.populate("serviceId", SERVICE_FIELDS);
  res.status(201).json(incident);
};

export const deleteIncident = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid incident ID");
  }

  const deleted = await Incident.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError(404, "Incident not found");
  }

  res.json({ message: "Incident deleted", id });
};