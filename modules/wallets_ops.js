const express = require('express');
const router = express.Router();
const db = require('../utils/database.js');
const logger = require('../utils/logger');
const { tokencheck, admincheck } = require('../utils/jwt');

//Get all wallets
router.get('/', tokencheck, admincheck, (req, res) => {
    let table = 'wallets';

    db.query(`SELECT * FROM ${table}`, (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json(results);
    });
});

//Get wallet by ID
router.get('/:id', tokencheck, admincheck, (req, res) => {
    let table = 'wallets';
    let walletId = req.params.id;
    
    if (!walletId) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query(`SELECT * FROM ${table} WHERE id = ?`, [walletId], (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Wallet nem található!' });
        }
        return res.status(200).json(results[0]);
    });
});

//Get wallet by user ID
router.get('/user/:userId', tokencheck, (req, res) => {
    let table = 'wallets';
    let userId = req.params.userId;

    if (!userId) {
        return res.status(400).json({ error: 'User ID is required!' });
    }

    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [userId], (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Wallet nem található!' });
        }
        return res.status(200).json(results[0]);
    });
});

//User can create a wallet
router.post('/', tokencheck, (req, res) => {
    let table = 'wallets';
    let { user_id, balance } = req.body;

    if (!user_id || balance === undefined) {
        return res.status(400).json({ error: 'User ID and balance are required!' });
    }

    db.query(`INSERT INTO ${table} (user_id, balance) VALUES (?, ?)`, [user_id, balance], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(201).json({ message: 'Wallet sikeresen létrehozva!', walletId: results.insertId });
    });
});

//User can update their wallet balance
router.put('/:id', tokencheck, (req, res) => {
    let table = 'wallets';
    let walletId = req.params.id;
    let { balance } = req.body;

    if (!balance && balance !== 0 && walletId !== undefined) {
        return res.status(400).json({ error: 'Missing update details.' });
    }

    db.query(`UPDATE ${table} SET balance = ? WHERE id = ?`, [balance, walletId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Wallet nem található!' });
        }
        return res.status(200).json({ message: 'Wallet sikeresen frissítve!' });
    });
});

//User can delete their wallet
router.delete('/:id', tokencheck, (req, res) => {
    let table = 'wallets';
    let walletId = req.params.id;

    if (!walletId) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query(`DELETE FROM ${table} WHERE id = ?`, [walletId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Wallet nem található!' });
        }
        return res.status(200).json({ message: 'Wallet sikeresen törölve!' });
    });
});

//Admin can delete any wallet
router.delete('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'wallets';
    let walletId = req.params.id;

    if (!walletId) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query(`DELETE FROM ${table} WHERE id = ?`, [walletId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Wallet nem található!' });
        }
        return res.status(200).json({ message: 'Wallet sikeresen törölve!' });
    });
});

//Admin can update any wallet balance
router.put('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'wallets';
    let walletId = req.params.id;
    let { balance } = req.body;

    if (balance === undefined && walletId !== undefined) {
        return res.status(400).json({ error: 'Missing update details.' });
    }

    db.query(`UPDATE ${table} SET balance = ? WHERE id = ?`, [balance, walletId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Wallet nem található!' });
        }
        return res.status(200).json({ message: 'Wallet sikeresen frissítve!' });
    });
});


module.exports = router;