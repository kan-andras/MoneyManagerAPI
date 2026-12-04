const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

router.get('/', tokencheck, (req, res) =>{
    let table = 'recurring_transactions';
    let start = req.body.start;
    let end = req.body.end;

    //check if the user can see the calendar of the transactions
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek tranzakciók a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott naptárhoz!'});
        }

        db.query(`SELECT * FROM ${table} WHERE next_date BETWEEN ? AND ?`, [start, end], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json( results );
        });
    });
});



module.exports = router;