// Vercel Serverless Function wrapper for Express app
const app = require('../server/dist/app').default || require('../server/dist/app');
module.exports = app;
