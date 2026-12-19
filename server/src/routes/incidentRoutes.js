import { Router } from "express";
import {
  getIncidentStats,
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addIncidentUpdate,
  deleteIncident,
} from "../controllers/incidentController.js";

const router = Router();

router.get("/stats", getIncidentStats);
router.route("/").get(getIncidents).post(createIncident);
router
  .route("/:id")
  .get(getIncidentById)
  .patch(updateIncident)
  .delete(deleteIncident);
router.post("/:id/updates", addIncidentUpdate);

export default router;