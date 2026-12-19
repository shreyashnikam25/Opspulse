import mongoose from "mongoose";
import Service from "../models/Service.js";
import Incident from "../models/Incident.js";
import { AppError } from "../middleware/errorHandler.js";

const ALLOWED_FIELDS = [
  "name",
  "team",
  "ownerName",
  "ownerEmail",
  "environment",
  "description",
];

// Single aggregation avoids N+1 queries when showing incident counts per service
const getIncidentCountMap = async () => {
  const counts = await Incident.aggregate([
    {
      $group: {
        _id: "$serviceId",
        totalIncidents: { $sum: 1 },
        openIncidents: {
          $sum: { $cond: [{ $ne: ["$status", "Resolved"] }, 1, 0] },
        },
      },
    },
  ]);

  return new Map(
    counts.map((c) => [
      String(c._id),
      { totalIncidents: c.totalIncidents, openIncidents: c.openIncidents },
    ])
  );
};

export const getServices = async (req, res) => {
  const [services, countMap] = await Promise.all([
    Service.find().sort({ name: 1 }).lean(),
    getIncidentCountMap(),
  ]);

  const enriched = services.map((service) => {
    const stats = countMap.get(String(service._id)) || {
      totalIncidents: 0,
      openIncidents: 0,
    };
    return { ...service, ...stats };
  });

  res.json(enriched);
};

export const getServiceById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid service ID");
  }

  const service = await Service.findById(id).lean();
  if (!service) {
    throw new AppError(404, "Service not found");
  }

  const [totalIncidents, openIncidents] = await Promise.all([
    Incident.countDocuments({ serviceId: id }),
    Incident.countDocuments({ serviceId: id, status: { $ne: "Resolved" } }),
  ]);

  res.json({ ...service, totalIncidents, openIncidents });
};

export const createService = async (req, res) => {
  const body = req.body || {};
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) payload[field] = body[field];
  }

  const service = await Service.create(payload);
  res.status(201).json({
    ...service.toObject(),
    totalIncidents: 0,
    openIncidents: 0,
  });
};

export const updateService = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid service ID");
  }

  const service = await Service.findById(id);
  if (!service) {
    throw new AppError(404, "Service not found");
  }

  const body = req.body || {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) service[field] = body[field];
  }

  await service.save();
  res.json(service);
};

export const deleteService = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid service ID");
  }

  const service = await Service.findById(id);
  if (!service) {
    throw new AppError(404, "Service not found");
  }

  // Prevent orphaned incident references
  const linkedCount = await Incident.countDocuments({ serviceId: id });
  if (linkedCount > 0) {
    throw new AppError(
      409,
      `Cannot delete "${service.name}" while ${linkedCount} incident(s) reference it. Reassign or delete those incidents first.`
    );
  }

  await service.deleteOne();
  res.json({ message: "Service deleted", id });
};