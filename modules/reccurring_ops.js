const express = require('express');
const router = express.Router();
const db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

const validTypes = ['income', 'expense'];
const validFrequencies = ['daily', 'weekly', 'monthly', 'yearly'];

//Get all recurring transactions for the logged-in user
router.get('/', tokencheck, (req, res) => {
    db.query('SELECT r.* FROM recurring_transactions r JOIN wallets w ON r.wallet_id = w.ID WHERE w.user_id = ? ORDER BY r.next_date', [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        return res.status(200).json(results)
    });
});

//User can see their own recurring transactions
router.get('/user/:user_id', tokencheck, (req, res) => {
    const userId = Number(req.params.user_id);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: 'Érvénytelen felhasználóazonosító.' });
    }
    if (userId !== Number(req.user.id)) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó tranzakcióinak megtekintésére!' });
    }

    db.query('SELECT r.* FROM recurring_transactions r JOIN wallets w ON r.wallet_id = w.ID WHERE w.user_id = ? ORDER BY r.next_date', [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message })
        }
        return res.status(200).json(results);
    });
});

//Get recurring transaction by ID
router.get('/:id/:userId', tokencheck, (req, res) => {
    const id = Number(req.params.id);
    const userId = Number(req.params.userId);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: 'Érvénytelen azonosító.' });
    }
    if (userId !== Number(req.user.id)) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó tranzakcióinak megtekintésére!' });
    }

    db.query( 'SELECT r.* FROM recurring_transactions r JOIN wallets w ON r.wallet_id = w.ID WHERE r.ID = ? AND w.user_id = ?', [id, userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Ismétlődő tranzakció nem található!' });
        }
        return res.status(200).json(results[0]);
    });
});

router.post('/', tokencheck, (req, res) => {
    const data = req.body;
    const walletId = Number(data?.wallet_id);
    const categoryId = Number(data?.category_id);
    const amount = Number(data?.amount);
    const endDate = data?.end_date || null;
    const startDate = new Date(`${data?.start_date}T00:00:00.000Z`);
    const validStartDate = typeof data?.start_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.start_date) && !Number.isNaN(startDate.getTime()) && startDate.toISOString().slice(0, 10) === data.start_date;
    const parsedEndDate = endDate === null ? null : new Date(`${endDate}T00:00:00.000Z`);
    const validEndDate = endDate === null ||
        (typeof endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(endDate) && !Number.isNaN(parsedEndDate.getTime()) && parsedEndDate.toISOString().slice(0, 10) === endDate);

    if (!Number.isInteger(walletId) || walletId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0 || !validTypes.includes(data?.type) || !Number.isFinite(amount) || amount <= 0 || !validFrequencies.includes(data?.frequency) || !validStartDate || !validEndDate || (endDate !== null && endDate < data.start_date)) {
        return res.status(400).json({ error: 'Hiányzó vagy érvénytelen ismétlődő tranzakció adatok.' });
    }

    db.query('SELECT ID FROM wallets WHERE ID = ? AND user_id = ?', [walletId, req.user.id], (err, wallets) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (wallets.length === 0) {
            return res.status(404).json({ error: 'A megadott pénztárca nem található!' });
        }

        db.query('SELECT ID FROM categories WHERE ID = ? AND user_id = ? AND type = ?', [categoryId, req.user.id, data.type], (categoryErr, categories) => {
            if (categoryErr) {
                return res.status(500).json({ error: 'Database error: ' + categoryErr.message });
            }
            if (categories.length === 0) {
                return res.status(404).json({ error: 'A megadott kategória nem található vagy nem ehhez a típushoz tartozik!' });
            }
            db.query('INSERT INTO recurring_transactions (wallet_id, category_id, type, amount, note, frequency, start_date, end_date, next_date, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)',
                [
                    walletId,
                    categoryId,
                    data.type,
                    amount,
                    data.note || null,
                    data.frequency,
                    data.start_date,
                    endDate,
                    data.start_date,
                ],
                (insertErr, result) => {
                    if (insertErr) {
                        return res.status(500).json({ error: 'Database error: ' + insertErr.message });
                    }
                    return res.status(201).json({
                        message: 'Ismétlődő tranzakció sikeresen hozzáadva.',
                        id: result.insertId,
                    });
                },
            );
        });
    });
});

 //Activate or deactivate recurring transaction
router.patch('/:id/active', tokencheck, (req, res) => {
    const id = Number(req.params.id);
    const active = req.body?.active;
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Érvénytelen azonosító.' });
    }
    if (active !== true && active !== false && active !== 0 && active !== 1) {
        return res.status(400).json({ error: 'Érvénytelen állapot.' });
    }

    db.query('SELECT r.ID FROM recurring_transactions r JOIN wallets w ON r.wallet_id = w.ID WHERE r.ID = ? AND w.user_id = ?', [id, req.user.id], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Ismétlődő tranzakció nem található!' });
        }

        db.query('UPDATE recurring_transactions SET active = ? WHERE ID = ?', [active ? 1 : 0, id], (updateErr) => {
            if (updateErr) {
                return res.status(500).json({ error: 'Database error: ' + updateErr.message });
            }
            return res.status(200).json({ message: 'Ismétlődő tranzakció állapota frissítve.' });
        });
    });
});

//Update recurring transaction
router.patch('/:id', tokencheck, (req, res) => {
    const id = Number(req.params.id);
    const activeOnly = req.body && Object.keys(req.body).length === 1 && Object.hasOwn(req.body, 'active');
    const active = req.body?.active;
    let data;
    let walletId;
    let categoryId;
    let amount;
    let endDate;
    let startDate;

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Érvénytelen azonosító.' });
    }

    if (activeOnly) {
        if (active !== true && active !== false && active !== 0 && active !== 1) {
            return res.status(400).json({ error: 'Érvénytelen állapot.' });
        }
    }
    else {
        data = req.body;
        walletId = Number(data?.wallet_id);
        categoryId = Number(data?.category_id);
        amount = Number(data?.amount);
        endDate = data?.end_date || null;
        startDate = new Date(`${data?.start_date}T00:00:00.000Z`);
        const validStartDate = typeof data?.start_date === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(data.start_date) &&
            !Number.isNaN(startDate.getTime()) &&
            startDate.toISOString().slice(0, 10) === data.start_date;
        const parsedEndDate = endDate === null ? null : new Date(`${endDate}T00:00:00.000Z`);
        const validEndDate = endDate === null ||
            (typeof endDate === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(endDate) &&
                !Number.isNaN(parsedEndDate.getTime()) &&
                parsedEndDate.toISOString().slice(0, 10) === endDate);

        if (!Number.isInteger(walletId) || walletId <= 0 ||
            !Number.isInteger(categoryId) || categoryId <= 0 ||
            !validTypes.includes(data?.type) ||
            !Number.isFinite(amount) || amount <= 0 ||
            !validFrequencies.includes(data?.frequency) ||
            !validStartDate ||
            !validEndDate ||
            (endDate !== null && endDate < data.start_date)) {
            return res.status(400).json({ error: 'Hiányzó vagy érvénytelen ismétlődő tranzakció adatok.' });
        }
    }

    db.query('SELECT r.ID FROM recurring_transactions r JOIN wallets w ON r.wallet_id = w.ID WHERE r.ID = ? AND w.user_id = ?', [id, req.user.id], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Ismétlődő tranzakció nem található!' });
        }

        if (activeOnly) {
            return db.query(
                'UPDATE recurring_transactions SET active = ? WHERE ID = ?',
                [active ? 1 : 0, id],
                (updateErr) => {
                    if (updateErr) {
                        return res.status(500).json({ error: 'Database error: ' + updateErr.message });
                    }
                    return res.status(200).json({ message: 'Ismétlődő tranzakció állapota frissítve.' });
                },
            );
        }

        db.query('SELECT ID FROM wallets WHERE ID = ? AND user_id = ?', [walletId, req.user.id], (walletErr, wallets) => {
            if (walletErr) {
                return res.status(500).json({ error: 'Database error: ' + walletErr.message });
            }
            if (wallets.length === 0) {
                return res.status(404).json({ error: 'A megadott pénztárca nem található!' });
            }
            db.query('SELECT ID FROM categories WHERE ID = ? AND user_id = ? AND type = ?', [categoryId, req.user.id, data.type], (categoryErr, categories) => {
                if (categoryErr) {
                    return res.status(500).json({ error: 'Database error: ' + categoryErr.message });
                }
                if (categories.length === 0) {
                    return res.status(404).json({ error: 'A megadott kategória nem található vagy nem ehhez a típushoz tartozik!' });
                }
                db.query( 'UPDATE recurring_transactions SET wallet_id = ?, category_id = ?, type = ?, amount = ?, note = ?, frequency = ?, start_date = ?, end_date = ? WHERE ID = ?',
                    [
                        walletId,
                        categoryId,
                        data.type,
                        amount,
                        data.note || null,
                        data.frequency,
                        data.start_date,
                        endDate,
                        id,
                    ],
                    (updateErr) => {
                        if (updateErr) {
                            return res.status(500).json({ error: 'Database error: ' + updateErr.message });
                        }
                        return res.status(200).json({ message: 'Ismétlődő tranzakció sikeresen frissítve.' });
                    },
                );
            });
        });
    });
});

//User can delete their own recurring transaction
router.delete('/:id', tokencheck, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Érvénytelen azonosító.' });
    }

    db.query('DELETE r FROM recurring_transactions r JOIN wallets w ON r.wallet_id = w.ID WHERE r.ID = ? AND w.user_id = ?', [id, req.user.id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Ismétlődő tranzakció nem található!' });
        }
        return res.status(200).json({ message: 'Ismétlődő tranzakció törölve.' });
    });
});

module.exports = router;
