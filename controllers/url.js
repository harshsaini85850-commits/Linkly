const shortid = require("shortid");
const geoip = require("geoip-lite");
const Url = require("../models/url");

const RESERVED = ["login", "signup", "home", "analytics", "url"];

// returns an error message, or "" if the slug is fine
function validateSlug(slug) {
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(slug)) {
    return "Slug must be 3-30 characters: letters, numbers, - and _ only";
  }
  if (RESERVED.includes(slug.toLowerCase())) {
    return "That slug is reserved, please choose another";
  }
  return "";
}

// "::ffff:1.2.3.4" -> "1.2.3.4"
function cleanIp(ip) {
  return (ip || "").replace(/^::ffff:/, "");
}

// your own computer or your home network
function isLocalIp(ip) {
  return (
    ip === "" ||
    ip === "::1" ||
    ip === "127.0.0.1" ||
    /^10\./.test(ip) ||
    /^192\.168\./.test(ip) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
  );
}

function getLocation(ip) {
  if (isLocalIp(ip)) return { country: "Local", region: "", city: "" };

  const geo = geoip.lookup(ip);
  if (!geo) return { country: "Unknown", region: "", city: "" };

  return {
    country: geo.country || "Unknown",
    region: geo.region || "",
    city: geo.city || "",
  };
}

async function HandelGenerateNewShortUrl(req, res) {
  try {
    const body = req.body;

    if (!body.url) {
      return res.status(400).json({ error: "url is required" });
    }

    let code = (body.customSlug || "").trim();

    if (code) {
      const problem = validateSlug(code);
      if (problem) return res.status(400).json({ error: problem });

      const taken = await Url.findOne({ shortCode: code });
      if (taken) {
        return res.status(409).json({ error: "That slug is already taken" });
      }
    } else {
      code = shortid();
    }

    await Url.create({ shortCode: code, originalUrl: body.url });

    return res.json({ id: code });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "That slug is already taken" });
    }
    console.error("Create error:", error.message);
    return res.status(500).json({ error: "Server error" });
  }
}

async function HandleRedirect(req, res) {
  try {
    let ip = cleanIp(req.ip);

    // Testing only: /abc123?testip=8.8.8.8 fakes a visitor IP (off in production)
    if (process.env.NODE_ENV !== "production" && req.query.testip) {
      ip = cleanIp(String(req.query.testip));
    }

    const location = getLocation(ip);

    const entry = await Url.findOneAndUpdate(
      { shortCode: req.params.shortid, status: "active" },
      {
        $inc: { clicks: 1 },
        $push: {
          visitHistory: {
            timestamp: Date.now(),
            ip,
            userAgent: req.get("user-agent") || "",
            country: location.country,
            region: location.region,
            city: location.city,
          },
        },
      }
    );

    if (!entry) return res.status(404).send("Short URL not found");

    return res.redirect(entry.originalUrl);
  } catch (error) {
    console.error("Redirect error:", error.message);
    return res.status(500).send("Server error");
  }
}

// Change the slug of ONE link
async function HandleUpdateSlug(req, res) {
  try {
    const oldCode = req.params.shortid;
    const newCode = (req.body.newSlug || "").trim();

    const problem = validateSlug(newCode);
    if (problem) return res.status(400).json({ error: problem });

    if (newCode === oldCode) {
      return res.status(400).json({ error: "That is already the current slug" });
    }

    const entry = await Url.findOne({ shortCode: oldCode });
    if (!entry) return res.status(404).json({ error: "Short URL not found" });

    const taken = await Url.findOne({ shortCode: newCode });
    if (taken) {
      return res.status(409).json({ error: "That slug is already taken" });
    }

    entry.shortCode = newCode;
    await entry.save();

    return res.json({ shortCode: newCode });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "That slug is already taken" });
    }
    console.error("Update slug error:", error.message);
    return res.status(500).json({ error: "Server error" });
  }
}

// Analytics for ONE link
async function HandleGetAnalytics(req, res) {
  try {
    const result = await Url.findOne({ shortCode: req.params.shortid });

    if (!result) {
      return res.status(404).json({ error: "Short URL not found" });
    }

    const visits = result.visitHistory || [];

    return res.json({
      shortCode: result.shortCode,
      originalUrl: result.originalUrl,
      createdAt: result.createdAt,
      totalClicks: Math.max(result.clicks || 0, visits.length),
      analytics: visits,
    });
  } catch (error) {
    console.error("Analytics error:", error.message);
    return res.status(500).json({ error: "Server error" });
  }
}

// Analytics for ALL links
async function HandleGetAllAnalytics(req, res) {
  try {
    const urls = await Url.find().sort({ createdAt: -1 }).lean();

    const links = urls.map((u) => {
      const visits = u.visitHistory || [];
      return {
        shortCode: u.shortCode,
        originalUrl: u.originalUrl,
        createdAt: u.createdAt,
        status: u.status,
        totalClicks: Math.max(u.clicks || 0, visits.length),
        visits,
      };
    });

    return res.json({ links });
  } catch (error) {
    console.error("All analytics error:", error.message);
    return res.status(500).json({ error: "Server error" });
  }
}

module.exports = {
  HandelGenerateNewShortUrl,
  HandleRedirect,
  HandleUpdateSlug,
  HandleGetAnalytics,
  HandleGetAllAnalytics,
};