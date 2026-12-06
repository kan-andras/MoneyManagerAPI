//Pénztárca, kategória, típus, összeg, dátum, opcionális megjegyzés
//Kikötések: ellenőrzés, hogy pénztárca és kategória bejelentkezett userhez tartozik-e, ellenőrzés, hogy a pénztárcában van-e elég pénz a tranzakcióhoz
//Összeg pozitív lehet csak, kategória típusa = tranzakció típusa

const express = require('express');
const router = express.Router();
const db = require('../utils/database.js');
const { tokencheck, admincheck } = require('../utils/jwt');

router.post('/', tokencheck, (req, res) => {
    let table = 'transactions';
    let { wallet_id, category_id, type, amount, date, note } = req.body;

    // Ellenőrzés
    db.query(`SELECT * FROM wallets WHERE ID = ?`, [wallet_id], (err, walletResults) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (walletResults.length === 0) {
            return res.status(403).json({ error: 'A pénztárca nem található!' });
        }
        db.query(`SELECT * FROM categories WHERE ID = ?`, [category_id], (err, categoryResults) => {
            if (err) {
                return res.status(500).json({ error: 'Database error: ' + err.message });
            }
            if (categoryResults.length === 0) {
                return res.status(403).json({ error: 'A kategória nem található!' });
            }
            db.query(`SELECT * FROM wallets WHERE ID = ?`, [wallet_id], (err, walletBalanceResults) => {
                if (err) {
                    return res.status(500).json({ error: 'Database error: ' + err.message });
                }
                let walletBalance = walletBalanceResults[0].opening_balance;
                if (type === 'expense' && walletBalance < amount) {
                    return res.status(400).json({ error: 'Nincs elég pénz a pénztárcában a tranzakcióhoz!' });
                }
                db.query(`INSERT INTO ${table} (wallet_id, category_id, type, amount, transaction_date, note) VALUES (?, ?, ?, ?, ?, ?)`, [wallet_id, category_id, type, amount, date, note], (err, results) => {
                    if (err) {
                        return res.status(500).json({ error: 'Database error: ' + err.message });
                    }
                    // Wallet balance frissítése a tranzakció után
                    let newBalance = type === 'income' ? walletBalance + amount : walletBalance - amount;
                    db.query(`UPDATE wallets SET opening_balance = ? WHERE ID = ?`, [newBalance, wallet_id], (err, updateResults) => {
                        if (err) {
                            return res.status(500).json({ error: 'Database error: ' + err.message });
                        }
                        return res.status(200).json({ message: 'Tranzakció sikeresen hozzáadva', id: results.insertId });
                    });
                });
            });
        });
    });
});

//User can get their own transactions
router.get('/user/:user_id', tokencheck, (req, res) => {
    let table = 'transactions';
    let user_id = req.params.user_id;

    if (parseInt(user_id, 10) !== req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó tranzakcióinak megtekintésére!' });
    }

    db.query(`SELECT t.* FROM ${table} t JOIN wallets w ON t.wallet_id = w.ID JOIN categories c ON t.category_id = c.ID WHERE w.user_id = ?`, [user_id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Egyetlen tranzakció sem található ehhez a userhez!' });
        }
        return res.status(200).json(results);
    });
});

//Admin can get all transactions
router.get('/admin', tokencheck, admincheck, (req, res) => {
    let table = 'transactions';

    db.query(`SELECT t.*, w.name AS wallet_name, c.name AS category_name FROM ${table} t JOIN wallets w ON t.wallet_id = w.ID JOIN categories c ON t.category_id = c.ID`, (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        return res.status(200).json(results);
    });
});

//Get transaction by ID
router.get('/:id/:userId', tokencheck, (req, res) => {
    let table = 'transactions';
    let ID = req.params.id;
    let user_id = req.params.userId;

    if (parseInt(user_id, 10) !== req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó tranzakcióinak megtekintésére!' });
    }

    db.query(`SELECT t.* FROM ${table} t JOIN wallets w ON t.wallet_id = w.ID JOIN categories c ON t.category_id = c.ID WHERE t.ID = ? AND w.user_id = ?`, [ID, user_id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Tranzakció nem található!' });
        }
        return res.status(200).json(results[0]);
    });
});

//user can delete their own transaction
router.delete('/:id', tokencheck, (req, res) => {
    let table = 'transactions';
    let ID = req.params.id;

    db.query(`SELECT * FROM ${table} t JOIN wallets w ON t.wallet_id = w.ID WHERE t.ID = ? AND w.user_id = ?`, [ID, req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (results.length === 0) {
            return res.status(403).json({ error: 'A tranzakció nem a bejelentkezett userhez tartozik!' });
        }
        let transaction = results[0];
        let wallet_id = transaction.wallet_id;
        let amount = transaction.amount;
        let type = transaction.type;
        let walletBalance = transaction.opening_balance;
        let newBalance = type === 'income' ? walletBalance - amount : walletBalance + amount;

        db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, deleteResults) => {
            if (err) {
                return res.status(500).json({ error: 'Database error: ' + err.message });
            }
            db.query(`UPDATE wallets SET opening_balance = ? WHERE ID = ?`, [newBalance, wallet_id], (err, updateResults) => {
                if (err) {
                    return res.status(500).json({ error: 'Database error: ' + err.message });
                }
                return res.status(200).json({ message: 'Tranzakció sikeresen törölve' });
            });
        });
    });
});

//Admin can delete any transaction
router.delete('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'transactions';
    let ID = req.params.id;
    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Tranzakció nem található!' });
        }
        return res.status(200).json({ message: 'Tranzakció sikeresen törölve' });
    });
});

module.exports = router;