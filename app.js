const express = require('express');
const app = express();


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.text({ type: '*/*' }));


const rotasConsultas = require('./routes/consultas');
app.use('/consultas', rotasConsultas);

module.exports = app;
