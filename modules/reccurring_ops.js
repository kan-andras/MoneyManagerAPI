const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

//GET /recurring
router.get('/', tokencheck, (req, res) =>{
    let table = 'recurring_transactions';

    db.query(`SELECT * FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        else{
            return res.status(200).json(results); 
        }
    });
});

//POST /recurring
router.post('/', tokencheck, (req, res) =>{
    let data = req.body;
    let table = 'recurring_transactions';
    let fields = Object.keys(data).join(', ');
    let values = "'" + Object.values(data).join("', '") + "'";
    const requiredFields = ['wallet_id', 'category_id', 'type', 'amount', 'note', 'frequency', 'start_date', 'end_date', 'active'];

    //check if all required fields are present
    if (!requiredFields.every(field => data.hasOwnProperty(field))) {
        return res.status(400).json({error: 'Hiányzó mezők!'});
    }

    db.query(`SELECT * FROM ${table} WHERE wallet_id = ?`, [data.wallet_id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'A megadott Wallet nem található!'});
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
router.patch('/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let data = req.body;
    let table = 'recurring_transactions';

    db.query(`UPDATE ${table} SET ${data} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({error: 'Tranzakció nem található!' + err.message});
        }
        return res.status(200).json({
            message: 'Ismétlődő tranzakció sikeresen frissítve'
        });
    })
});

//DELETE /recurring/
router.delete('/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let table = 'recurring_transactions';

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

//PATCH /recurring/
router.patch('/:id', tokencheck, (req, res) =>{
    let ID = req.params.id;
    let { active } = req.body;
    let table = 'recurring_transactions';

    db.query(`UPDATE ${table} SET active = ? WHERE ID = ?`,[active, ID],(err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({error: 'Tranzakció nem található!'});
        }
        else{
            return res.status(200).json(results); 
        }
    });
});


module.exports = router;