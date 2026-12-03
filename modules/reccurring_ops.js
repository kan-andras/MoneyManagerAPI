const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

//GET /recurring
router.get('/recurring', tokencheck, (req, res) =>{
    let table = 'recurring_transactions';

    //check if the user is the owner of the recurring transaction
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincs ismétlődő tranzakció!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott tranzakcióhoz!'});
        }
        db.query(`SELECT * FROM ${table}`, (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            else{
                return res.status(200).json(results); 
            }
        });
    });
});

//POST /recurring
router.post('/recurring', tokencheck, (req, res) =>{
    let data = req.body;
    let table = 'recurring_transactions';
    let fields = Object.keys(data).join(', ');
    let values = "'" + Object.values(data).join("', '") + "'";

    //check if all required fields are present
    if (fields.includes('ID') || fields.includes('wallet_id') || fields.includes('category_id') || fields.includes('type') || fields.includes('amount') || fields.includes('note') || fields.includes('frequency') || fields.includes('start_date') || fields.includes('end_date') || fields.includes('next_date') || fields.includes('active')) {
        return res.status(400).json({error: 'Hiányzó kötelező mezők!'});
    }

    //check if the user is the owner of the recurring transaction
    db.query(`SELECT * FROM ${table} WHERE wallet_id = ? AND user_id = ?`, [data.wallet_id, req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott wallethez!'});
        }
        db.query(`INSERT INTO ${table} (${fields}) VALUES (${values})`, (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            else {
                return res.status(200).json({message: 'Ismétlődő tranzakció sikeresen hozzáadva', id: results.insertId});
            }
        });
    });
});


//PATCH /recurring/
router.patch('/recurring/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let data = req.body;
    let table = 'recurring_transactions';

    //check if the user is the owner of the recurring transaction
    db.query(`SELECT * FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Tranzakció nem található!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott tranzakcióhoz!'});
        }
        db.query(`UPDATE ${table} SET ${data} WHERE ID = ?`, [ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }

            if (results.affectedRows === 0) {
                return res.status(404).json({error: 'transaction not found!' + err.message});
            }
            return res.status(200).json({
                message: 'Ismétlődő tranzakció sikeresen frissítve'
            });
        })
    });
});

//DELETE /recurring/
router.delete('/recurring/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let table = 'recurring_transactions';

    //check if the user is the owner of the rescurring transaction
    db.query(`SELECT * FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Tranzakció nem található!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod törölni a megadott tranzakcióhoz!'});
        }
        db.query(`DELETE FROM ${table} WHERE ID = ?`,[ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            if (results.affectedRows === 0) {
                return res.status(404).json({error: 'Tranzakció nem található!'});
            }
            else{
                return res.status(200).json(results); 
            }
        });
    });
});

//PATCH /recurring/
router.patch('/recurring/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let { active } = req.body;
    let table = 'recurring_transactions';

    //check if the user is the owner of this recurring transaction
    db.query(`SELECT * FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Tranzakció nem található!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott tranzakcióhoz!'});
        }
        db.query(`UPDATE ${table} SET active = ? WHERE ID = ?`,[active, ID],(err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error: ' + err.message});
            }
            else{
                return res.status(200).json(results); 
            }
        });
    });
});


module.exports = router;