const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

//GET /transfer
router.get('/transfers', tokencheck, (req, res) =>{
    let table = 'transfers';

    db.query(`SELECT * FROM ${table}`, (err, result) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else {
            return res.status(200).json(results);
        }
    })
})

//POST /transher
router.post('/transfers', tokencheck, (req, res) => {
    let data = req.body;
    let table = 'transfers';
    let fields = Object.keys(data).join(', ');
    let values = "'" + Object.values(data).join("', '") + "'";

    db.query(`INSERT INTO ${table} (${fields}) VALUES (${values})`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else {
            return res.status(201).json({message: 'Az átutalás sikeresen hozzáadva', id: results.insertId});
        }
    })
})

//DELETE /transfer/
router.delete('/transfers/:id', tokencheck, (req, res) =>{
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


module.exports = router;