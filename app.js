const express = require('express');
const app = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.text({ type: '*/*' }));

// Rotas
const rotasConsultas = require('./routes/consultas');
app.use('/consultas', rotasConsultas);

module.exports = app;
