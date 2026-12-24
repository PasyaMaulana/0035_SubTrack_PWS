const express = require('express');
const openapi = require('../docs/openapi.json');

const router = express.Router();

// File Swagger UI diambil dari CDN karena Vercel tidak menyajikan file statis dari node_modules
const CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0';

const page = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SubTrack API - Dokumentasi</title>
  <link rel="stylesheet" href="${CDN}/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${CDN}/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({ url: '/api-docs/openapi.json', dom_id: '#swagger-ui', persistAuthorization: true });
  </script>
</body>
</html>`;

// GET /api-docs -> halaman Swagger UI
router.get('/', (req, res) => res.type('html').send(page));

// GET /api-docs/openapi.json -> dokumen OpenAPI
router.get('/openapi.json', (req, res) => res.json(openapi));

module.exports = router;
