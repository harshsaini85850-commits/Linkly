require("dotenv").config();

const express = require("express");
const connectDB = require("./connect");
const urlRoutes = require("./routes/url");
const userRouter = require("./routes/user");
const { HandleRedirect } = require("./controllers/url");

const app = express();
const PORT = 3000;

// needed to get the real visitor IP behind one proxy (Render, Nginx, etc.)
app.set("trust proxy", 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// EJS configuration
app.set("view engine", "ejs");
app.set("views", "./views");

// Pages (must be above the redirect route)
app.get("/", (req, res) => res.render("login"));
app.get("/login", (req, res) => res.render("login"));
app.get("/signup", (req, res) => res.render("signup"));
app.get("/home", (req, res) => res.render("home"));
app.get("/analytics", (req, res) => res.render("home2"));

// API routes
app.use("/url", urlRoutes);
app.use("/", userRouter);

// Short URL redirect: KEEP THIS LAST
app.get("/:shortid", HandleRedirect);

// Start server after MongoDB connects
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
});