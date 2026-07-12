// Vercel Serverless Function - AI Butler Backend
const appModule = require('../server/dist/app');
const app = appModule.default || appModule;
module.exports = app;
