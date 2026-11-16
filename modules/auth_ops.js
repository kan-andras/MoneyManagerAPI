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
        return res.status(400).json({ error: 'Missing required fields!' });
    }

    if (values[password] !== values[confirm_password]) {
        return res.status(400).json({ error: 'Passwords do not match!' });
    }

    db.query(`SELECT * FROM ${table} WHERE email = ?`, [values[email]], (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length > 0) {
            return res.status(400).json({ error: 'Email already exists!' });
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
            return res.status(201).json({ message: 'User registered successfully!' });
        });
    });
});
    
//Login a user
router.post('/login', (req, res) => {
    let table = 'users';
    let email = req.body.email;
    let password = req.body.password;

    if (!email || !password) {
        return res.status(400).json({ error: 'Missing required fields!' });
    }

    db.query(`SELECT * FROM ${table} WHERE email = ?`, [email], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password!' });
        }

        const token = generateToken({ 
            id: results[0].id,
            email: results[0].email,
            name: results[0].name,
            role: results[0].role 
        });

        return res.status(200).json({ message: 'Login successful!', token: token });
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
            return res.status(404).json({ error: 'User not found!' });
        }
        if (results[0].id !== userId) {
            return res.status(403).json({ error: 'Access denied!' });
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