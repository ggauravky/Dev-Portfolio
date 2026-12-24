// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const Contact = require("../models/Contact");
const { logger } = require("../utils/logger");

// The public contact form was removed (D-207). Messages already saved stay readable.

// @desc    Get all contacts (for admin/personal use)
// @route   GET /api/contact
// @access  Private (you can add authentication later)
exports.getAllContacts = async (req, res) => {
  const reqLogger = req.log || logger;
  try {
    const { status, limit = 50, page = 1 } = req.query;

    const query = {};
    if (["unread", "read", "replied"].includes(status)) {
      query.status = status;
    }

    const rawPage = Number.parseInt(page, 10);
    const rawLimit = Number.parseInt(limit, 10);
    const pageNumber = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const limitNumber = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 100)
      : 50;

    const contacts = await Contact.find(query)
      .sort({ createdAt: -1 })
      .limit(limitNumber)
      .skip((pageNumber - 1) * limitNumber);

    const total = await Contact.countDocuments(query);

    res.status(200).json({
      success: true,
      count: contacts.length,
      total,
      page: pageNumber,
      pages: Math.ceil(total / limitNumber),
      data: contacts,
    });
  } catch (error) {
    reqLogger.error({ err: error }, "Get contacts error");
    res.status(500).json({
      success: false,
      message: "Failed to fetch contacts",
    });
  }
};

// @desc    Get contact statistics
// @route   GET /api/contact/stats
// @access  Private
exports.getContactStats = async (req, res) => {
  const reqLogger = req.log || logger;
  try {
    const totalContacts = await Contact.countDocuments();
    const unreadContacts = await Contact.countDocuments({ status: "unread" });
    const readContacts = await Contact.countDocuments({ status: "read" });
    const repliedContacts = await Contact.countDocuments({ status: "replied" });

    // Get contacts from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentContacts = await Contact.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });

    res.status(200).json({
      success: true,
      data: {
        total: totalContacts,
        unread: unreadContacts,
        read: readContacts,
        replied: repliedContacts,
        last30Days: recentContacts,
      },
    });
  } catch (error) {
    reqLogger.error({ err: error }, "Get contact stats error");
    res.status(500).json({
      success: false,
      message: "Failed to fetch statistics",
    });
  }
};
