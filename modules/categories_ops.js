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
    let categoryId = req.params.id;

    if (!categoryId) {
        return res.status(400).json({ error: 'Category ID is required!' });
    }

    db.query(`SELECT * FROM ${table} WHERE id = ?`, [categoryId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Category not found!' });
        }
        return res.status(200).json(results[0]);
    });
});

//User can see her own categories
router.get('/user/:userId', tokencheck, (req, res) => {
    let table = 'categories';
    let userId = req.params.userId;

    if (!userId) {
        return res.status(400).json({ error: 'User ID is required!' });
    }

    db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'No categories found for this user!' });
        }
        return res.status(200).json(results);
    });
});

//Create new category (user and admin)
router.post('/', tokencheck, (req, res) => {
    let table = 'categories';
    let { name, type, user_id } = req.body;

    if (!name || !type || !user_id) {
        return res.status(400).json({ error: 'Missing required fields!' });
    }

    db.query(`INSERT INTO ${table} (name, type, user_id) VALUES (?, ?, ?)`, [name, type, user_id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        return res.status(201).json({ message: 'Category created successfully!', categoryId: results.insertId });
    });
});

//Update category user her own category
router.put('/:id', tokencheck, (req, res) => {
    let table = 'categories';
    let categoryId = req.params.id;
    let { name, type } = req.body;
    let userId = req.user.id;

    if (!name || !type) {
        return res.status(400).json({ error: 'Missing required fields!' });
    }

    db.query(`UPDATE ${table} SET name = ?, type = ? WHERE id = ? AND user_id = ?`, [name, type, categoryId, userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Category not found or you do not have permission to update this category!' });
        }
        return res.status(200).json({ message: 'Category updated successfully!' });
    });
});

//Delete category user her own category
router.delete('/:id', tokencheck, (req, res) => {
    let table = 'categories';
    let categoryId = req.params.id;
    let userId = req.user.id;

    db.query(`DELETE FROM ${table} WHERE id = ? AND user_id = ?`, [categoryId, userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Category not found or you do not have permission to delete this category!' });
        }
        return res.status(200).json({ message: 'Category deleted successfully!' });
    });
});

//Admin can delete any category
router.delete('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'categories';
    let categoryId = req.params.id;
    
db.query(`DELETE FROM ${table} WHERE id = ?`, [categoryId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Category not found!' });
        }
        return res.status(200).json({ message: 'Category deleted successfully!' });
    });
});

//Admin can update any category
router.put('/admin/:id', tokencheck, admincheck, (req, res) => {
    let table = 'categories';
    let categoryId = req.params.id;
    let { name, type } = req.body;

    if (!name || !type) {
        return res.status(400).json({ error: 'Missing required fields!' });
    }

    db.query(`UPDATE ${table} SET name = ?, type = ? WHERE id = ?`, [name, type, categoryId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error!' });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ error: 'Category not found!' });
        }
        return res.status(200).json({ message: 'Category updated successfully!' });
    });
});

module.exports = router;