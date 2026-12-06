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
    let ID = req.params.id;
    
    if (!ID) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query(`SELECT * FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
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
router.get('/user/:user_id', tokencheck, (req, res) => {
    let table = 'wallets';
    let user_id = req.params.user_id;
    // Check if the user is requesting their own wallet
    if (parseInt(user_id) !== req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó pénztárcáinak megtekintésére!' });
    }


    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [user_id], (err, results) => {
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
    let { user_id, opening_balance } = req.body;

    if (!user_id || opening_balance === undefined) {
        return res.status(400).json({ error: 'User ID és egyenleg szükséges!' });
    }

    db.query(`INSERT INTO ${table} (user_id, opening_balance) VALUES (?, ?)`, [user_id, opening_balance], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(201).json({ message: 'Wallet sikeresen létrehozva!', ID: results.insertId });
    });
});

//User can update their wallet balance
router.patch('/:id', tokencheck, (req, res) => {
    let table = 'wallets';
    let ID = req.params.id;
    let { opening_balance } = req.body;

    if (!opening_balance && opening_balance !== 0 && ID !== undefined) {
        return res.status(400).json({ error: 'Missing update details.' });
    }

    db.query(`UPDATE ${table} SET opening_balance = ? WHERE ID = ?`, [opening_balance, ID], (err, results) => {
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
    let ID = req.params.id;

    if (!ID) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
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
    let ID = req.params.id;

    if (!ID) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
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
router.patch('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'wallets';
    let ID = req.params.id;
    let { opening_balance } = req.body;

    if (opening_balance === undefined && ID !== undefined) {
        return res.status(400).json({ error: 'Missing update details.' });
    }

    db.query(`UPDATE ${table} SET opening_balance = ? WHERE ID = ?`, [opening_balance, ID], (err, results) => {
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