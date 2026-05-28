const express = require('express');
const router = express.Router();
const db = require('../db');
const { route } = require('../app');


router.get('/produtos', (req, res) => {
    const query = 'SELECT * FROM produtos';
    db.query(query, (err, results) => {
        if (err) {
            console.error("erro ao buscar produtos:", err);
            res.status(500).json({ error: "erro ao buscar produtos" });
        } else {
            res.json(results);
        }
    });
});

router.post('/produtos/post', (req, res) => {
    const { nome, valor, quantidade, categoria } = req.body;
    const query = 'INSERT INTO produtos (nome, valor, quantidade, categoria) VALUES (?, ?, ?, ?)';
    db.query(query, [nome, valor, quantidade, categoria], (err, results) => {
        if (err) {
            console.error("erro ao adicionar", err);
            res.status(500).json({ error: "erro ao adicionar" });
        }
        else {
            res.json({ message: "produto adicionado", id: results.insertId });
        }
    });
});

router.get('/produtos/valor', (req, res) => {
    const query = 'SELECT categoria, SUM(valor * quantidade) AS total FROM produtos GROUP BY categoria';
    db.query(query, (err, results) => {
        if (err) {
            console.error("erro ao buscar valores:", err);
            res.status(500).json({ error: "erro ao buscar valores" });
        } else {
            res.json(results);
        }
    });
});

router.post('/produtos/entrada', (req, res) => {
    let body = req.body;

    if (typeof body === 'string' && body.trim().length > 0) {
        try {
            body = JSON.parse(body);
        } catch (parseError) {
            return res.status(400).json({
                error: 'Não foi possível parsear o corpo como JSON.',
                message: parseError.message,
                receivedBody: req.body
            });
        }
    }

    const { tipo, quantidade, produtos_id } = body ?? {};

    if (!body || Object.keys(body).length === 0) {
        return res.status(400).json({
            error: 'Corpo da requisição vazio ou não foi enviado como JSON/urlencoded.',
            help: 'Use Content-Type: application/json e envie { tipo, quantidade, produtos_id } no corpo.',
            receivedBody: req.body
        });
    }

    if (!tipo || quantidade == null || !produtos_id) {
        return res.status(400).json({
            error: 'Campos obrigatórios ausentes: tipo, quantidade e produtos_id.',
            receivedBody: req.body
        });
    }

    // Verifica se o produto existe antes de registrar a movimentação
    db.query('SELECT id FROM produtos WHERE id = ?', [produtos_id], (err, productResults) => {
        if (err) {
            console.error('erro ao verificar produto:', err);
            return res.status(500).json({ error: 'erro ao verificar produto' });
        }

        if (!productResults.length) {
            return res.status(404).json({ error: 'produto não encontrado', produtos_id });
        }

        const queryInsert = 'INSERT INTO movimentacoes (data_registro, tipo, quantidade, produtos_id) VALUES (NOW(), ?, ?, ?)';
        db.query(queryInsert, [tipo, quantidade, produtos_id], (err, results) => {
            if (err) {
                console.error("erro ao registrar entrada:", err);
                return res.status(500).json({ error: "erro ao registrar entrada", detail: err.message });
            }
            const queryUpdate = 'UPDATE produtos SET quantidade = quantidade + ? WHERE id = ?';
            db.query(queryUpdate, [quantidade, produtos_id], (err, updateResults) => {
                if (err) {
                    console.error("erro ao atualizar quantidade:", err);
                    return res.status(500).json({ error: "erro ao atualizar quantidade", detail: err.message });
                }
                res.json({ message: "entrada registrada", id: results.insertId });
            });
        });
    });
});

router.post('/produtos/saida', (req, res) => {
    const { tipo, quantidade, produtos_id } = req.body;
    const queryInsert = 'INSERT INTO movimentacoes (data_registro, tipo, quantidade, produtos_id) VALUES (NOW(), ?, ?, ?)';
    db.query(queryInsert, [tipo, quantidade, produtos_id], (err, results) => {
        if (err) {
            console.error("erro ao registrar saída:", err);
            res.status(500).json({ error: "erro ao registrar saída" });
        }
        else {
            const queryUpdate = 'UPDATE produtos SET quantidade = quantidade - ? WHERE id = ?';
            db.query(queryUpdate, [quantidade, produtos_id], (err, updateResults) => {
                if (err) {
                    console.error("erro ao atualizar quantidade:", err);
                    res.status(500).json({ error: "erro ao atualizar quantidade" });
                }
                res.json({ message: "saída registrada", id: results.insertId });
            });
        }
    });
});

module.exports = router;