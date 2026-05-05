'use strict';

const express = require('express');
const auth    = require('../middleware/auth');

const router = express.Router();

// GET /api/me — return authenticated user record
router.get('/', auth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
