const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

router.get('/calendar', tokencheck, (req, res) =>{
    let table = 'recurring_transactions';
    let start = req.body.start;
    let end = req.body.end;

    db.query(`SELECT * FROM ${table} WHERE next_date BETWEEN ? AND ?`, [start, end], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json( results );
    })
});



module.exports = router;