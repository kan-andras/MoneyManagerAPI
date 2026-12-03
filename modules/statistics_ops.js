const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');

//GET /statistics/summary
router.get('/summary', tokencheck, (req, res) =>{
    let table = 'transactions';

    //check if the user can see the summary of the transactions
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek tranzakciók a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott összegzéshez!'});
        }
        db.query(`SELECT 
            (SELECT SUM(amount) FROM ${table} WHERE type = ?) AS total_income, 
            (SELECT SUM(amount) FROM ${table} WHERE type = ?) AS total_expense`, ["income", "expense"], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json(results);
        });
    });
});

//GET /statistics/monthly
router.get('/monthly', tokencheck, (req, res) =>{
    let table = 'transactions';

    //check if the user can see the monthly statistics of the transactions
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek tranzakciók a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott havi statisztikához!'});
        }
        db.query(`SELECT MONTH(transaction_date) AS month, type, SUM(amount) AS total FROM ${table} GROUP BY MONTH(transaction_date), type`, (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json(results);
        });
    });
});

//GET /statistics/categories
router.get('/categories', tokencheck, (req, res) =>{
    let table = 'transactions';

    //check if the user can see the category statistics of the categories
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek tranzakciók a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott kategória statisztikához!'});
        }

        db.query(`SELECT c.name, SUM(t.amount) AS total FROM ${table} t JOIN categories c ON t.category_id = c.ID WHERE t.type = 'expense' GROUP BY c.name`, (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json(results);
        })
    });
});

//GET /statistics/balance-history
router.get('/balance-history', tokencheck, (req, res) =>{
    let table = 'transactions';

    //check if the user can see the balance history of the statistics
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek tranzakciók a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott egyenleg történethez!'});
        }

        db.query(`SELECT transaction_date, amount, type FROM ${table} ORDER BY transaction_date`, (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json(results);
        });
    });
});

//GET /statistics/wallets
router.get('/wallets', tokencheck, (req, res) =>{
    let table = 'wallets';

    //check if the user can see the wallets of the statistics
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek pénztárcák a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott pénztárcákhoz!'});
        }
        db.query(`SELECT * FROM ${table}`, (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json(results);
        });
    });
})

//GET /statistics/top-expenses
router.get('/top-expenses', tokencheck, (req, res) =>{
    let table = 'transactions';

    //check if the user can see the top expenses of the statistics
    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error: ' + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: 'Nincsenek tranzakciók a felhasználóhoz!'});
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({error: 'Nincs jogosultságod a megadott top kiadásokhoz!'});
        }

        db.query(`SELECT * FROM ${table} where type = ? ORDER BY amount DESC LIMIT 10`, ["expense"], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error: ' + err.message});
            }
            return res.status(200).json(results);
        });
    });
});

module.exports = router;