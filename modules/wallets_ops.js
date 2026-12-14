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
        return res.status(200).json(results);
    });
});

//User can create a wallet
router.post('/', tokencheck, (req, res) => {
    const { wallet_name, description, currency, opening_balance } = req.body;

    if (typeof wallet_name !== 'string' || !wallet_name.trim() || wallet_name.trim().length > 100 || typeof currency !== 'string' || !currency.trim() || currency.trim().length > 100 || (description !== undefined && description !== null && typeof description !== 'string') || opening_balance === undefined || !Number.isFinite(Number(opening_balance)) || Number(opening_balance) < 0) 
    {
        return res.status(400).json({ error: 'Érvényes név szükséges, illetve pénznem és nem negatív egyenleg!' });
    }

    db.query(
        'INSERT INTO wallets (user_id, wallet_name, description, currency, opening_balance) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, wallet_name.trim(), description?.trim() || null, currency.trim(), opening_balance],
        (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(201).json({ message: 'Wallet sikeresen létrehozva!', ID: results.insertId });
    });
});

//User can update their wallet balance
router.patch('/:id', tokencheck, (req, res) => {
    const ID = req.params.id;
    const { wallet_name, description, currency, opening_balance } = req.body;
    const updates = [];
    const params = [];

    if (wallet_name !== undefined) {
        if (typeof wallet_name !== 'string' || !wallet_name.trim() || wallet_name.trim().length > 100) {
            return res.status(400).json({ error: 'A pénztárca neve nem lehet üres!' });
        }
        updates.push('wallet_name = ?');
        params.push(wallet_name.trim());
    }

    if (description !== undefined) {
        if (description !== null && typeof description !== 'string') {
            return res.status(400).json({ error: 'Érvénytelen leírás!' });
        }
        updates.push('description = ?');
        params.push(description?.trim() || null);
    }

    if (currency !== undefined) {
        if (typeof currency !== 'string' || !currency.trim() || currency.trim().length > 100) {
            return res.status(400).json({ error: 'A pénznem nem lehet üres!' });
        }
        updates.push('currency = ?');
        params.push(currency.trim());
    }

    if (opening_balance !== undefined) {
        if (!Number.isFinite(Number(opening_balance)) || Number(opening_balance) < 0) {
            return res.status(400).json({ error: 'Az egyenleg nem lehet negatív!' });
        }
        updates.push('opening_balance = ?');
        params.push(opening_balance);
    }

    if (updates.length === 0) {
        return res.status(400).json({ error: 'Nincs módosítandó adat!' });
    }

    params.push(ID, req.user.id);
    db.query(`UPDATE wallets SET ${updates.join(', ')} WHERE ID = ? AND user_id = ?`, params, (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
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
    const ID = req.params.id;

    if (!ID) {
        return res.status(400).json({ error: 'Wallet ID is required!' });
    }

    db.query('DELETE FROM wallets WHERE ID = ? AND user_id = ?', [ID, req.user.id], (err, results) => {
        if (err) {
            if (err.code === 'ER_ROW_IS_REFERENCED_2') {
                return res.status(409).json({ error: 'A pénztárca kapcsolódó tranzakciók miatt nem törölhető!' });
            }
            logger.error(`Database query error: ${err.message}`);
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