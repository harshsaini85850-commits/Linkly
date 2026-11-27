const shortid = require("shortid");
const Url = require("../models/url");
const User = require("../models/user");
const bcrypt = require("bcrypt");

// Generate Short URL
async function HandelGenerateNewShortUrl(req, res) {
  const body = req.body;

  if (!body.url) {
    return res.status(400).json({
      error: "url is required",
    });
  }

  const shortID = shortid();

  await Url.create({
    shortCode: shortID,
    originalUrl: body.url,
  });

  return res.json({
    id: shortID,
  });
}

// Get URL Analytics
async function HandleGetAnalytics(req, res) {
  try {
    const shortid = req.params.shortid;

    const result = await Url.findOne({ shortCode: shortid });

    if (!result) {
      return res.status(404).json({
        error: "Short URL not found",
      });
    }

    return res.json({
      totalClicks: result.visitHistory.length,
      analytics: result.visitHistory,
    });
  } catch (error) {
    console.error("Analytics error:", error.message);

    return res.status(500).json({
      error: "Server error",
    });
  }
}

// Register User
async function registerUser(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).render("signup", {
        error: "All fields are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).render("signup", {
        error: "Password must be at least 8 characters",
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).render("signup", {
        error: "Email already registered",
      });
    }

    // Hash the password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    await User.create({
      username,
      email,
      password: hashedPassword,
    });

    return res.redirect("/login");
  } catch (error) {
    console.error("Signup error:", error.message);

    if (error.code === 11000) {
      return res.status(409).render("signup", {
        error: "Email already registered",
      });
    }

    return res.status(500).render("signup", {
      error: "Something went wrong. Please try again.",
    });
  }
}

// Login User
async function handleUserLogin(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).render("login", {
        error: "Email and password are required",
      });
    }

    // Password is hidden by default in the User schema, so explicitly select it
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).render("login", {
        error: "Invalid email or password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).render("login", {
        error: "Invalid email or password",
      });
    }

    return res.redirect("/home");
    
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).render("login", {
      error: "Something went wrong. Please try again.",
    });
  }
}

module.exports = {
  HandelGenerateNewShortUrl,
  HandleGetAnalytics,
  registerUser,
  handleUserLogin,
};