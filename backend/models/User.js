// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    googleId: {
      type: String,
      required: [true, "Google account ID is required"],
      trim: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
    },
    displayName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    name: {
      type: String,
      required: [true, "Display name is required"],
      trim: true,
      maxlength: 120,
    },
    givenName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    familyName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    emailVerified: {
      type: Boolean,
      default: true,
      index: true,
    },
    locale: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      maxlength: 20,
    },
    picture: {
      type: String,
      trim: true,
      default: "",
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2048,
    },
    avatarPublicId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
      select: false,
    },
    bio: {
      type: String,
      trim: true,
      default: "",
      maxlength: 180,
    },
    location: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    website: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
      validate: {
        validator(value) {
          if (!value) return true;
          try {
            const url = new URL(value);
            return url.protocol === "http:" || url.protocol === "https:";
          } catch {
            return false;
          }
        },
        message: "Website must be a valid http or https URL",
      },
    },
    // Consent to offer emails: given on /login or in My Activity, withdrawn there.
    offersOptIn: {
      type: Boolean,
      default: false,
    },
    offersConsentAt: {
      type: Date,
      default: null,
    },
    offersWithdrawnAt: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
    lastWelcomeEmailAt: {
      type: Date,
      default: null,
    },
    lastWelcomeBackEmailAt: {
      type: Date,
      default: null,
    },
    welcomeEmailSentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    welcomeBackEmailSentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLoginEmailType: {
      type: String,
      enum: ["none", "welcome", "welcome_back"],
      default: "none",
    },
    lastLoginEmailProviderId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },
    lastLoginEmailEventId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    recentLoginEmailEventIds: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
