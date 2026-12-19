import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Service name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Service name must be at least 2 characters"],
      maxlength: [80, "Service name cannot exceed 80 characters"],
    },
    team: {
      type: String,
      required: [true, "Owning team is required"],
      trim: true,
      maxlength: [60, "Team name cannot exceed 60 characters"],
    },
    ownerName: {
      type: String,
      required: [true, "Owner name is required"],
      trim: true,
      maxlength: [80, "Owner name cannot exceed 80 characters"],
    },
    ownerEmail: {
      type: String,
      required: [true, "Owner email is required"],
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please enter a valid email address",
      ],
    },
    environment: {
      type: String,
      enum: {
        values: ["dev", "staging", "prod"],
        message: "Environment must be dev, staging, or prod",
      },
      default: "prod",
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, "Description cannot exceed 300 characters"],
      default: "",
    },
  },
  { timestamps: true }
);

const Service = mongoose.model("Service", serviceSchema);

export default Service;