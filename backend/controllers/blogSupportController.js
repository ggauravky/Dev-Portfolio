// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const BlogPost = require("../models/BlogPost");
const Support = require("../models/Support");
const { logger } = require("../utils/logger");
// Generated from the site's own articles by scripts/sync-blog-registry.mjs.
const blogRegistry = new Map(Object.entries(require("../data/blogRegistry.json")));

const normalizeSlug = (value) => String(value || "").trim().toLowerCase();
const normalizeTitle = (value) => String(value || "").trim().slice(0, 220);
const normalizeName = (value) => String(value || "").trim().slice(0, 120);
const normalizeEmail = (value) => String(value || "").trim().toLowerCase().slice(0, 320);
const normalizePicture = (value) => String(value || "").trim().slice(0, 2048);

const toPublicSupportData = (supportCount, supported) => ({
  supported: Boolean(supported),
  totalSupporters: Number.isFinite(Number(supportCount)) ? Number(supportCount) : 0,
});

/** The title comes from the registry. Anything the browser sends as one is ignored. */
const ensureBlogPostExists = async (slug) => {
  const existing = await BlogPost.findOne({ slug });
  if (existing) return existing;

  const title = normalizeTitle(blogRegistry.get(slug));
  try {
    return await BlogPost.create({ slug, title, content: title });
  } catch (error) {
    if (Number(error?.code) === 11000) return BlogPost.findOne({ slug });
    throw error;
  }
};

const parseSlugs = (rawSlugs) => {
  return String(rawSlugs || "")
    .split(",")
    .map((value) => normalizeSlug(value))
    .filter((value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    .slice(0, 100);
};

exports.getSupportStatus = async (req, res) => {
  const slug = normalizeSlug(req.query.slug);

  const blogPost = await BlogPost.findOne({ slug }).select("_id supportCount");
  if (!blogPost) {
    return res.status(200).json({
      success: true,
      message: "Support status fetched",
      data: toPublicSupportData(0, false),
    });
  }

  let supported = false;

  if (req.authUser?.id) {
    supported = Boolean(
      await Support.exists({
        userId: req.authUser.id,
        blogPostId: blogPost._id,
      })
    );
  }

  return res.status(200).json({
    success: true,
    message: "Support status fetched",
    data: toPublicSupportData(blogPost.supportCount, supported),
  });
};

exports.getSupportCounts = async (req, res) => {
  const slugs = parseSlugs(req.query.slugs);

  if (slugs.length === 0) {
    return res.status(200).json({
      success: true,
      message: "Support counts fetched",
      data: {
        counts: {},
      },
    });
  }

  const posts = await BlogPost.find({ slug: { $in: slugs } }).select("slug supportCount");
  const counts = Object.fromEntries(slugs.map((slug) => [slug, 0]));

  posts.forEach((post) => {
    counts[post.slug] = Number(post.supportCount) || 0;
  });

  return res.status(200).json({
    success: true,
    message: "Support counts fetched",
    data: {
      counts,
    },
  });
};

exports.supportBlogPost = async (req, res) => {
  const reqLogger = req.log || logger;

  try {
    const slug = normalizeSlug(req.body.slug);
    if (!blogRegistry.has(slug)) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }
    const blogPost = await ensureBlogPostExists(slug);
    const supporterSnapshot = {
      name: normalizeName(req.authUser?.name),
      email: normalizeEmail(req.authUser?.email),
      picture: normalizePicture(req.authUser?.picture),
    };
    const blogSnapshot = {
      slug: normalizeSlug(blogPost.slug),
      title: blogRegistry.get(slug),
    };

    let alreadySupported = false;

    try {
      const supportResult = await Support.updateOne(
        {
          userId: req.authUser.id,
          blogPostId: blogPost._id,
        },
        {
          $set: {
            supporterSnapshot,
            blogSnapshot,
          },
          $setOnInsert: {
            userId: req.authUser.id,
            blogPostId: blogPost._id,
          },
        },
        {
          upsert: true,
        }
      );

      alreadySupported = Number(supportResult.upsertedCount || 0) === 0;
    } catch (error) {
      if (Number(error?.code) === 11000) {
        alreadySupported = true;
      } else {
        throw error;
      }
    }

    // Derived from the records, so a crash between the two writes repairs itself
    // on the next support. Support is never withdrawn, so $max is safe in parallel.
    const records = await Support.countDocuments({ blogPostId: blogPost._id });
    await BlogPost.updateOne({ _id: blogPost._id }, { $max: { supportCount: records } });

    const updatedPost = await BlogPost.findById(blogPost._id).select("supportCount");

    return res.status(200).json({
      success: true,
      message: alreadySupported ? "Already supported" : "Thanks for supporting",
      data: {
        alreadySupported,
        supported: true,
        totalSupporters: Number(updatedPost?.supportCount || 0),
      },
    });
  } catch (error) {
    reqLogger.error({ err: error }, "Blog support action failed");
    return res.status(500).json({
      success: false,
      message: "Unable to process support right now",
    });
  }
};

exports.getMySupports = async (req, res) => {
  try {
    const supports = await Support.find({ userId: req.authUser.id })
      .sort({ createdAt: -1 })
      .populate("blogPostId", "title slug supportCount")
      .lean();

    const items = supports
      .map((record) => {
        const liveBlog = record.blogPostId || null;
        const fallbackSlug = normalizeSlug(record.blogSnapshot?.slug);
        const fallbackTitle = normalizeTitle(record.blogSnapshot?.title) || "Blog Post";

        const resolvedSlug = liveBlog?.slug || fallbackSlug;
        if (!resolvedSlug) {
          return null;
        }

        return {
          id: String(record._id),
          createdAt: record.createdAt,
          blog: {
            id: liveBlog?._id ? String(liveBlog._id) : String(record.blogPostId || ""),
            title: blogRegistry.get(resolvedSlug) || liveBlog?.title || fallbackTitle,
            slug: resolvedSlug,
            supportCount: Number(liveBlog?.supportCount || 0),
          },
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      message: "Your supports fetched",
      data: {
        items,
      },
    });
  } catch (error) {
    logger.error({ err: error }, "Failed to fetch my supports");
    return res.status(500).json({
      success: false,
      message: "Unable to fetch your supports",
    });
  }
};
