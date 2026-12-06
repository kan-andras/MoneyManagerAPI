const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

//GET /statistics/summary
router.get('/summary', tokencheck, (req, res) =>{
    let table = 'transactions';

    db.query(`SELECT 
        (SELECT SUM(amount) FROM ${table} WHERE type = ?) AS total_income, 
        (SELECT SUM(amount) FROM ${table} WHERE type = ?) AS total_expense`, ["income", "expense"], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json(results);
    });
});

//GET /statistics/monthly
router.get('/monthly', tokencheck, (req, res) =>{
    let table = 'transactions';

    //check if the user can see the monthly statistics of the transactions
    db.query(`SELECT MONTH(transaction_date) AS month, type, SUM(amount) AS total FROM ${table} GROUP BY MONTH(transaction_date), type`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json(results);
    });
});

//GET /statistics/categories
router.get('/categories', tokencheck, (req, res) =>{
    let table = 'transactions';

    db.query(`SELECT c.name, SUM(t.amount) AS total FROM ${table} t JOIN categories c ON t.category_id = c.ID WHERE t.type = 'expense' GROUP BY c.name`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json(results);
    });
});

//GET /statistics/balance-history
router.get('/balance-history', tokencheck, (req, res) =>{
    let table = 'transactions';

    db.query(`SELECT transaction_date, amount, type FROM ${table} ORDER BY transaction_date`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json(results);
    });
});

//GET /statistics/wallets
router.get('/wallets', tokencheck, (req, res) =>{
    let table = 'wallets';

    db.query(`SELECT * FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json(results);
    });
})

//GET /statistics/top-expenses
router.get('/top-expenses', tokencheck, (req, res) =>{
    let table = 'transactions';

    db.query(`SELECT * FROM ${table} where type = ? ORDER BY amount DESC LIMIT 10`, ["expense"], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        return res.status(200).json(results);
    });
});

module.exports = router;