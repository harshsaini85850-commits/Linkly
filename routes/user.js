const router = require("express").Router();

const {
  registerUser,
  handleUserLogin,
} = require("../controllers/user.controller");

// Signup route
router.post("/signUp", registerUser);

// Login route
router.post("/login", handleUserLogin);



module.exports = router;