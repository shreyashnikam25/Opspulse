import mongoose from "mongoose";

const updateNoteSchema = new mongoose.Schema(
  {
    author: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      maxlength: [80, "Author name cannot exceed 80 characters"],
    },
    message: {
      type: String,
      required: [true, "Update note cannot be empty"],
      trim: true,
      maxlength: [1000, "Update note cannot exceed 1000 characters"],
    },
  },
  { timestamps: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Incident title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Associated service is required"],
      index: true,
    },
    severity: {
      type: String,
      enum: {
        values: ["P1", "P2", "P3"],
        message: "Severity must be P1, P2, or P3",
      },
      default: "P2",
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["Open", "Investigating", "Resolved"],
        message: "Status must be Open, Investigating, or Resolved",
      },
      default: "Open",
      index: true,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [80, "Assignee name cannot exceed 80 characters"],
      default: "Unassigned",
    },
    resolutionSummary: {
      type: String,
      trim: true,
      maxlength: [1500, "Resolution summary cannot exceed 1500 characters"],
      default: "",
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    updates: {
      type: [updateNoteSchema],
      default: [],
    },
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;