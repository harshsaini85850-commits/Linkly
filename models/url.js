const mongoose = require("mongoose");

const urlSchema = new mongoose.Schema(
  {
    originalUrl: {
      type: String,
      required: [true, "Original URL is required"],
      trim: true,
    },

    shortCode: {
      type: String,
      required: [true, "Short code is required"],
      unique: true,
      index: true,
      trim: true,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    clicks: {
      type: Number,
      default: 0,
      min: 0,
    },

    visitHistory: [
      {
        timestamp: { type: Date, default: Date.now },
        ip: { type: String, default: "" },
        userAgent: { type: String, default: "" },
        country: { type: String, default: "" },
        region: { type: String, default: "" },
        city: { type: String, default: "" },
      },
    ],

    status: {
      type: String,
      enum: ["active", "disabled", "blocked"],
      default: "active",
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    passcode: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Url = mongoose.model("Url", urlSchema);

module.exports = Url;