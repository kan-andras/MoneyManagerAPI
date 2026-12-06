//Bevételi és kiadási kategóriák kezelése
//Kategoriák listázása, létrehozása, frissítése, törlése

const express = require('express');
const router = express.Router();
const db = require('../utils/database.js');
const { tokencheck, admincheck } = require('../utils/jwt');

//Get all categories
router.get('/', tokencheck, admincheck, (req, res) => {
    let table = 'categories';
    
    db.query(`SELECT * FROM ${table}`, (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(200).json(results);
    });
});

//Get category by ID
router.get('/:id', tokencheck, admincheck, (req, res) => {
    let table = 'categories';
    let ID = req.params.id;

    if (!ID) {
        return res.status(400).json({ error: 'Category ID szükséges!' });
    }

    db.query(`SELECT * FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Category nem található!' });
        }
        return res.status(200).json(results[0]);
    });
});

//User can see her own categories (Ha átírja megkapja másét....JAVÍTANI)
router.get('/user/:userId', tokencheck, (req, res) => {
    let table = 'categories';
    let user_id = req.params.userId;

    if (!user_id) {
        return res.status(400).json({ error: 'User ID szükséges!' });
    }

    // Check if the user is requesting their own categories
    if (parseInt(user_id) !== req.user.id) {
        return res.status(403).json({ error: 'Nincs jogosultságod más felhasználó kategóriáinak megtekintésére!' });
    }

    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [user_id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Egyetlen category sem található ehhez a userhez!' });
        }
        return res.status(200).json(results);
    });
});

//Create new category (user and admin)
router.post('/', tokencheck, (req, res) => {
    let table = 'categories';
    let { name, type, user_id, color, icon } = req.body;

    if (!name || !type || !user_id || !color || !icon) {
        return res.status(400).json({ error: 'Hiányzó adatok!' });
    }

    db.query(`INSERT INTO ${table} (name, type, user_id, color, icon) VALUES (?, ?, ?, ?, ?)`, [name, type, user_id, color, icon], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(201).json({ message: 'Category sikeresen létrehozva!', categoryId: results.insertId });
    });
});

//Update category user her own category (Ha átírja megkapja másét....JAVÍTANI)
router.patch('/:id/:userId', tokencheck, (req, res) => {
    let table = 'categories';
    let ID = req.params.id;
    let { name, type, color, icon } = req.body;
    let user_id = req.params.userId;

    if (!name || !type || !color || !icon || !user_id) {
        return res.status(400).json({ error: 'Hiányzó adatok!' });
    }

    //Check if the category belongs to the user
    db.query(`SELECT * FROM ${table} WHERE ID = ? AND user_id = ?`, [ID, user_id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if(results.length === 0) {
            return res.status(404).json({ error: 'Category nem található!' });
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({ error: 'Nincs jogosultságod frissíteni ezt a category-t!' });
        }
        db.query(`UPDATE ${table} SET name = ?, type = ?, color = ?, icon = ? WHERE ID = ? AND user_id = ?`, [name, type, color, icon, ID, user_id], (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Database error!' });
            }
            if (results.affectedRows === 0) {
                return res.status(404).json({ error: 'Category nem található!' });
            }
            return res.status(200).json({ message: 'Category sikeresen frissítve!' });
        });
    });
});

//Delete category user her own category
router.delete('/:id/:userId', tokencheck, (req, res) => {
    let table = 'categories';
    let ID = req.params.id;
    let user_id = req.params.userId;

    //Check if the category belongs to the user
    db.query(`SELECT * FROM ${table} WHERE ID = ? AND user_id = ?`, [ID, user_id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Category nem található!' });
        }
        if (results[0].user_id !== req.user.id) {
            return res.status(403).json({ error: 'Nincs jogosultságod törölni ezt a category-t!' });
        }
        db.query(`DELETE FROM ${table} WHERE ID = ? AND user_id = ?`, [ID, user_id], (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Database error!' });
            }
            if (results.affectedRows === 0) {
                return res.status(404).json({ error: 'Category nem található vagy nincs jogosultságod törölni ezt a category-t!' });
            }
            return res.status(200).json({ message: 'Category sikeresen törölve!' });
        });
    });
});

//Admin can delete any category
router.delete('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'categories';
    let ID = req.params.id;
    
    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Category nem található!' });
        }
        return res.status(200).json({ message: 'Category sikeresen törölve!' });
    });
});

//Admin can update any category
router.patch('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'categories';
    let ID = req.params.id;
    let { name, type, color, icon } = req.body;

    if (!name || !type || !color || !icon) {
        return res.status(400).json({ error: 'Hiányzó adatok!' });
    }

    db.query(`UPDATE ${table} SET name = ?, type = ?, color = ?, icon = ? WHERE ID = ?`, [name, type, color, icon, ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Category nem található!' });
        }
        return res.status(200).json({ message: 'Category sikeresen frissítve!' });
    });
});

module.exports = router;