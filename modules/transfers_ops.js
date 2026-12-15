const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck, admincheck } = require('../utils/jwt.js');

//GET /transfer
router.get('/admin', tokencheck, admincheck, (req, res) =>{
    let table = 'transfers';

    db.query(`SELECT * FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else {
            return res.status(200).json(results);
        }
    })
})

//Get user her own transfers
router.get('/user/:userId', tokencheck, (req, res) => {
    let table = 'transfers';
    let user_id = req.params.userId;

    if (parseInt(user_id, 10) !== req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó átutalásainak megtekintésére!' });
    }

    db.query(`SELECT DISTINCT t.* FROM ${table} t JOIN wallets w ON w.ID IN (t.source_id, t.target_id) WHERE w.user_id = ?`, [user_id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else {
            return res.status(200).json(results);
        }
    });
});

//POST /transher
router.post('/', tokencheck, (req, res) =>{
    const {source_id, target_id, sent_amount, received_amount, transfer_date, date, note, summary, comment} = req.body;

    const effectiveDate = transfer_date ?? date;
    const effectiveNote = note ?? summary ?? comment ?? null;

    if (!source_id || !target_id || !sent_amount || !received_amount || !effectiveDate) {
        return res.status(400).json({error: 'Hiányzó mezők! source_id, target_id, sent_amount, received_amount, transfer_date szükséges!'});
    }
    if (Number(source_id) === Number(target_id)) {
        return res.status(400).json({error: 'A forrás és a cél pénztárca nem lehet ugyanaz!'});
    }
    if (!Number.isFinite(Number(sent_amount)) || Number(sent_amount) <= 0 || !Number.isFinite(Number(received_amount)) || Number(received_amount) <= 0) {
        return res.status(400).json({error: 'Az összegeknek nullánál nagyobb számoknak kell lenniük!'});
    }

    db.query('SELECT COUNT(*) AS count FROM wallets WHERE ID IN (?, ?) AND user_id = ?', [source_id, target_id, req.user.id], (walletError, walletResults) => {
            if (walletError) {
                return res.status(500).json({error: 'Database query error: ' + walletError.message});
            }

            if (walletResults[0].count !== 2) {
                return res.status(403).json({error: 'A pénztárcák nem a bejelentkezett felhasználóhoz tartoznak!'});
            }

            db.query('INSERT INTO transfers (source_id, target_id, sent_amount, received_amount, transfer_date, note) VALUES (?, ?, ?, ?, ?, ?)', [source_id, target_id, sent_amount, received_amount, effectiveDate, effectiveNote], (err, results) => {
                    if (err) {
                        return res.status(500).json({error: 'Database query error: ' + err.message});
                    }
                    return res.status(200).json({message: 'Az átutalás sikeresen hozzáadva!', id: results.insertId});
                }
            );
        }
    );
});

//DELETE /transfer/admin/:id
router.delete('/admin/:id', tokencheck, admincheck, (req, res) =>{
    let ID = req.params.id;
    let table = 'transfers';

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else {
            return res.status(200).json({message: 'Az átutalás sikeresen törlődött!', results});
        }
    });
})

//DELETE transfers
router.delete('/', tokencheck, admincheck, (req, res) =>{
    let table = 'transfers';
    db.query(`DELETE FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else {
            return res.status(200).json({message: 'Az összes átutalás sikeresen törlődött!', results});
        }
    });
});

//Delete user her own transfer by ID
router.delete('/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let table = 'transfers';

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({error: 'Az átutalás nem található.'});
        }
        else {
            return res.status(200).json({message: 'Az átutalás sikeresen törlődött!', results});
        }
    });
});




module.exports = router;