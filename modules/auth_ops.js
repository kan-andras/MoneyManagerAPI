const express = require('express');
const router = express.Router();
const { generateToken, tokencheck, admincheck } = require('../utils/jwt');
const db = require('../utils/database.js');
const logger = require('../utils/logger');
const sha1 = require('sha1');

//Register a new user
router.post('/register', (req, res) => {
    const { name, email, password, confirm_password } = req.body;

    if (!name || !email || !password || !confirm_password) {
        return res.status(400).json({ error: 'Hiányzó kötelező mezők!' });
    }

    if (password !== confirm_password) {
        return res.status(400).json({ error: 'A jelszavak nem egyeznek!' });
    }

    db.query('SELECT ID FROM users WHERE email = ?', [email], (err, results) => {
        if (err) {
            logger.error(`Database query error: ${err.message}`);
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length > 0) {
            return res.status(400).json({ error: 'Email már regisztrálva van!' });
        }

        db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, sha1(password), 'user'], (err) => {
                if (err) {
                    logger.error(`Database query error: ${err.message}`);
                    return res.status(500).json({ error: 'Database error!' });
                }
                return res.status(201).json({ message: 'User sikeresen regisztrálva!' });
            }
        );
    });
});
    
//Login a user
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Hiányzó kötelező mezők!' });
    }

    //Check the password is correct and the email exists in the database
    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(401).json({ error: 'Nem létező email vagy jelszó!' });
        }
        if (results[0].password !== sha1(password)) {
            return res.status(401).json({ error: 'Belépés megtagadva!' });
        }

        const user = results[0];
        const token = generateToken({
            id: user.ID,
            email: user.email,
            name: user.name,
            role: user.role
        });

        return res.status(200).json({ message: 'Bejelentkezés sikeres!', token: token });
    });
});

//Profile change (just email and name)
router.patch('/user/change-profile/:id', tokencheck, (req, res) => {
    const { name, email } = req.body;

    if (!name && !email) {
        return res.status(400).json({ error: 'Hiányzó kötelező mezők!' });
    }
    
    const ID = req.params.id;

    if (ID != req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod a profil módosításához!' });
    }

    let updates = [];
    let params = [];

    if (name) {
        updates.push('name = ?');
        params.push(name);
    }

    if (email) {
        updates.push('email = ?');
        params.push(email);
    }

    if (updates.length === 0) {
        return res.status(400).json({ error: 'Nincs változtatás!' });
    }

    params.push(ID);

    db.query(`UPDATE users SET ${updates.join(', ')} WHERE ID = ?`, params, (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        const token = generateToken({
            id: req.user.id,
            email: email || req.user.email,
            name: name || req.user.name,
            role: req.user.role
        });
        return res.status(200).json({ message: 'Profil sikeresen frissítve!', token });
    });
});


//Password change (just password)
router.patch('/user/change-password/:id', tokencheck, (req, res) => {
    const { old_password, new_password, confirm_new_password } = req.body;

    if (!old_password || !new_password || !confirm_new_password) {
        return res.status(400).json({ error: 'Hiányzó kötelező mezők!' });
    }

    if (new_password !== confirm_new_password) {
        return res.status(400).json({ error: 'Az új jelszavak nem egyeznek!' });
    }

    if (new_password === old_password) {
        return res.status(400).json({ error: 'Az új jelszó nem lehet ugyanaz, mint a régi!' });
    }

    const ID = req.params.id;

    if (ID != req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod a jelszó módosításához!' });
    }

    db.query('SELECT password FROM users WHERE ID = ?', [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'User nem található!' });
        }
        if (results[0].password !== sha1(old_password)) {
            return res.status(401).json({ error: 'A régi jelszó nem egyezik!' });
        }
        if (results[0].password === sha1(new_password)) {
            return res.status(400).json({ error: 'Az új jelszó nem lehet ugyanaz, mint a régi!' });
        }
        db.query('UPDATE users SET password = ? WHERE ID = ?', [sha1(new_password), ID], (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Database error!' });
            }
            return res.status(200).json({ message: 'Jelszó sikeresen frissítve!' });
        });
    });
});

//Delete own account
router.delete('/user', tokencheck, (req, res) => {
    let table = 'users';
    let ID = req.user.id;

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ message: 'User fiók sikeresen törölve!' });
    });
});

//Delete user accounts (admin only)
router.delete('/users/:id', tokencheck, admincheck, (req, res) => {
    let table = 'users';
    let ID = req.params.id;

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ message: 'User fiók sikeresen törölve!' });
    });
});

//Get user info (just her own info)
router.get('/user', tokencheck, (req, res) => {
    let table = 'users';
    let ID = req.user.id;
    
    db.query(`SELECT ID, name, email, role, registered_at FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'User nem található!' });
        }
        return res.status(200).json({ user: results[0] });
    });
});

//Get all users (admin only)
router.get('/users', tokencheck, admincheck, (req, res) => {
    let table = 'users';

    db.query(`SELECT ID, name, email, role FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json({ users: results });
    });
});

module.exports = router;