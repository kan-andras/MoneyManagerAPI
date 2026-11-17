const express = require('express');
const router = express.Router();
const { generateToken, tokencheck, admincheck } = require('../utils/jwt');
const db = require('../utils/database.js');
const logger = require('../utils/logger');
const sha1 = require('sha1');

//Register a new user
router.post('/register', (req, res) => {
    let table = 'users';
    let data = req.body;

    let fields = Object.keys(data);
    let values = Object.values(data);

    let name = fields.indexOf('name');
    let email = fields.indexOf('email');
    let password = fields.indexOf('password');
    let confirm_password = fields.indexOf('confirm_password');

    if (name < 0 || email < 0 || password < 0 || confirm_password < 0) {
        return res.status(400).json({ error: 'Hiányzó kötelező mezők!' });
    }

    if (values[password] !== values[confirm_password]) {
        return res.status(400).json({ error: 'A jelszavak nem egyeznek!' });
    }

    db.query(`SELECT * FROM ${table} WHERE email = ?`, [values[email]], (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length > 0) {
            return res.status(400).json({ error: 'Email már regisztrálva van!' });
        }
        if (password > 0) 
        {
            values[password] = sha1(values[password]);
        }

        fields.splice(confirm_password, 1);
        values.splice(confirm_password, 1);

        fields = fields.join(', ');
        values = "'" + values.join("', '") + "'";

        db.query(`INSERT INTO ${table} (${fields}) VALUES (${values})`, (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Database error!' });
            }
            return res.status(201).json({ message: 'User sikeresen regisztrálva!' });
        });
    });
});
    
//Login a user
router.post('/login', (req, res) => {
    let table = 'users';
    let email = req.body.email;
    let password = req.body.password;

    if (!email || !password) {
        return res.status(400).json({ error: 'Hiányzó kötelező mezők!' });
    }

    db.query(`SELECT * FROM ${table} WHERE email = ?`, [email], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(401).json({ error: 'Nem létező email vagy jelszó!' });
        }

        const token = generateToken({ 
            id: results[0].id,
            email: results[0].email,
            name: results[0].name,
            role: results[0].role 
        });

        return res.status(200).json({ message: 'Bejelentkezés sikeres!', token: token });
    });
});

//Update user info
router.put('/user', tokencheck, (req, res) => {
    let table = 'users';
    let userId = req.user.id;
    let name = req.body.name;
    let email = req.body.email;
    if (!name || !email) {
        return res.status(400).json({ error: 'Missing required fields!' });
    }
    db.query(`UPDATE ${table} SET name = ?, email = ? WHERE id = ?`, [name, email, userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ message: 'User info sikeresen frissítve!' });
    });
});

//Delete own account
router.delete('/user', tokencheck, (req, res) => {
    let table = 'users';
    let userId = req.user.id;

    db.query(`DELETE FROM ${table} WHERE id = ?`, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ message: 'User account sikeresen törölve!' });
    });
});

//Delete user accounts (admin only)
router.delete('/users/:id', tokencheck, admincheck, (req, res) => {
    let table = 'users';
    let userId = req.params.id;

    db.query(`DELETE FROM ${table} WHERE id = ?`, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ message: 'User account sikeresen törölve!' });
    });
});

//Get user info
router.get('/user', tokencheck, (req, res) => {
    let table = 'users';
    let userId = req.user.id;
    
    db.query(`SELECT id, name, email, role FROM ${table} WHERE id = ?`, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'User nem található!' });
        }
        if (results[0].id !== userId) {
            return res.status(403).json({ error: 'Belépés megtagadva!' });
        }

        return res.status(200).json({ user: results[0] });
    });
});

//Get all users (admin only)
router.get('/users', tokencheck, admincheck, (req, res) => {
    let table = 'users';
    let userId = req.user.id;

    db.query(`SELECT id, name, email, role FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ users: results });
    });
});

module.exports = router;