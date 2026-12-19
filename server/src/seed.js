import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Service from "./models/Service.js";
import Incident from "./models/Incident.js";

const sampleServices = [
  {
    name: "Auth API",
    team: "Identity",
    ownerName: "Aarav Kulkarni",
    ownerEmail: "aarav.k@opspulse.dev",
    environment: "prod",
    description: "Handles JWT issuance, OAuth callbacks, and session refresh.",
  },
  {
    name: "Payment Service",
    team: "Billing",
    ownerName: "Priya Deshmukh",
    ownerEmail: "priya.d@opspulse.dev",
    environment: "prod",
    description: "Processes UPI, card payments, refunds, and gateway webhooks.",
  },
  {
    name: "Notification Worker",
    team: "Platform",
    ownerName: "Rohan Joshi",
    ownerEmail: "rohan.j@opspulse.dev",
    environment: "prod",
    description: "Consumes queue events to send emails, SMS, and push alerts.",
  },
  {
    name: "Search Service",
    team: "Discovery",
    ownerName: "Sneha Patil",
    ownerEmail: "sneha.p@opspulse.dev",
    environment: "staging",
    description: "Indexes catalog items and serves autocomplete search queries.",
  },
  {
    name: "File Storage",
    team: "Infra",
    ownerName: "Vikram Nair",
    ownerEmail: "vikram.n@opspulse.dev",
    environment: "dev",
    description: "Manages pre-signed upload URLs and media asset processing.",
  },
];

const seed = async () => {
  try {
    await connectDB();

    await Incident.deleteMany({});
    await Service.deleteMany({});

    const createdServices = await Service.insertMany(sampleServices);
    const byName = Object.fromEntries(
      createdServices.map((service) => [service.name, service._id])
    );

    const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);

    const sampleIncidents = [
      {
        title: "Checkout returning 500 on UPI payments",
        description:
          "Customers attempting UPI checkout receive HTTP 500 after gateway redirect. Error logs show invalid signature responses.",
        serviceId: byName["Payment Service"],
        severity: "P1",
        status: "Investigating",
        assignee: "Priya Deshmukh",
        updates: [
          {
            author: "Priya Deshmukh",
            message: "Confirmed 100% failure rate on UPI callback handler since 18:40 IST.",
          },
          {
            author: "Shreyash Nikam",
            message: "Checking whether rotated webhook secret propagated to prod pods.",
          },
        ],
      },
      {
        title: "Token refresh endpoint timing out intermittently",
        description:
          "Roughly 8% of /auth/refresh calls take over 10 seconds under peak load, causing forced logouts on mobile clients.",
        serviceId: byName["Auth API"],
        severity: "P1",
        status: "Open",
        assignee: "Aarav Kulkarni",
        updates: [
          {
            author: "Aarav Kulkarni",
            message: "Spike correlates with high connection count on primary DB pool.",
          },
        ],
      },
      {
        title: "Password reset emails delayed by 20 minutes",
        description:
          "Transactional emails are backing up in the retry queue due to SMTP rate-limit responses.",
        serviceId: byName["Notification Worker"],
        severity: "P2",
        status: "Investigating",
        assignee: "Rohan Joshi",
        updates: [
          {
            author: "Rohan Joshi",
            message: "Queue depth reached 4,200 messages; lowering worker concurrency to stop 429 throttling.",
          },
        ],
      },
      {
        title: "Autocomplete returns stale deleted products",
        description:
          "Items removed from the catalog still appear in staging search suggestions for up to 15 minutes.",
        serviceId: byName["Search Service"],
        severity: "P2",
        status: "Open",
        assignee: "Sneha Patil",
        updates: [],
      },
      {
        title: "Duplicate webhook deliveries triggering double logs",
        description:
          "Non-2xx responses during gateway retries caused duplicate audit log entries on successful card payments.",
        serviceId: byName["Payment Service"],
        severity: "P2",
        status: "Resolved",
        assignee: "Priya Deshmukh",
        resolutionSummary:
          "Added idempotency check keyed on gateway eventId and returned HTTP 200 immediately for already-processed events.",
        resolvedAt: hoursAgo(12),
        updates: [
          {
            author: "Priya Deshmukh",
            message: "Deployed idempotency patch and verified with replayed webhook payload.",
          },
        ],
      },
      {
        title: "Large PDF uploads failing above 10 MB",
        description:
          "Dev environment upload endpoint returns 413 Payload Too Large when QA uploads sample invoices.",
        serviceId: byName["File Storage"],
        severity: "P3",
        status: "Open",
        assignee: "Vikram Nair",
        updates: [],
      },
      {
        title: "OAuth callback fails when state param has '+'",
        description:
          "Edge-case query decoding issue caused login redirect failures for ~1% of social sign-ins.",
        serviceId: byName["Auth API"],
        severity: "P2",
        status: "Resolved",
        assignee: "Aarav Kulkarni",
        resolutionSummary:
          "Switched state token encoding to URL-safe Base64 and added unit tests covering special characters.",
        resolvedAt: hoursAgo(30),
        updates: [
          {
            author: "Aarav Kulkarni",
            message: "Patch rolled out; zero callback decode errors in the last 24 hours.",
          },
        ],
      },
      {
        title: "Push notification template missing order ID",
        description:
          "Dispatched SMS/push copy renders 'Order #undefined' for express-tier shipments.",
        serviceId: byName["Notification Worker"],
        severity: "P3",
        status: "Investigating",
        assignee: "Unassigned",
        updates: [
          {
            author: "Rohan Joshi",
            message: "Payload key changed from order_id to orderId in upstream event schema.",
          },
        ],
      },
      {
        title: "Staging search cluster high memory usage",
        description:
          "Heap usage climbed steadily to 87% overnight after bulk re-indexing job.",
        serviceId: byName["Search Service"],
        severity: "P3",
        status: "Resolved",
        assignee: "Sneha Patil",
        resolutionSummary:
          "Reduced batch size from 5,000 to 500 documents per bulk request and cleared orphaned index snapshots.",
        resolvedAt: hoursAgo(48),
        updates: [],
      },
      {
        title: "Image thumbnail worker crashing on HEIC uploads",
        description:
          "Unsupported image format from iOS devices throws an unhandled decode exception in the dev pipeline.",
        serviceId: byName["File Storage"],
        severity: "P2",
        status: "Open",
        assignee: "Vikram Nair",
        updates: [],
      },
      {
        title: "Refund status stuck in Pending after timeout",
        description:
          "Refund reconciliation job stopped marking settled refunds when the gateway timed out on first poll.",
        serviceId: byName["Payment Service"],
        severity: "P1",
        status: "Resolved",
        assignee: "Priya Deshmukh",
        resolutionSummary:
          "Implemented exponential backoff retry for reconciliation polling and backfilled 14 stuck refund records.",
        resolvedAt: hoursAgo(72),
        updates: [
          {
            author: "Priya Deshmukh",
            message: "Backfill complete; finance confirmed all 14 refund statuses match settlement sheet.",
          },
        ],
      },
      {
        title: "Weekly digest email sent twice to internal QA",
        description:
          "Cron schedule overlap during container restart triggered two digest dispatches.",
        serviceId: byName["Notification Worker"],
        severity: "P3",
        status: "Resolved",
        assignee: "Rohan Joshi",
        resolutionSummary:
          "Added a distributed lock key per digest date window before sending.",
        resolvedAt: hoursAgo(96),
        updates: [],
      },
    ];

    const createdIncidents = await Incident.insertMany(sampleIncidents);
    console.log(
      `Seed complete: ${createdServices.length} services, ${createdIncidents.length} incidents inserted.`
    );
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();