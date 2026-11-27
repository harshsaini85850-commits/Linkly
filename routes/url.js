const express = require("express");
const router = express.Router();
const {
  HandelGenerateNewShortUrl,
  HandleUpdateSlug,
  HandleGetAnalytics,
  HandleGetAllAnalytics,
} = require("../controllers/url");

router.post("/", HandelGenerateNewShortUrl);

router.get("/analytics", HandleGetAllAnalytics);
router.get("/analytics/:shortid", HandleGetAnalytics);

router.patch("/:shortid", HandleUpdateSlug);

module.exports = router;