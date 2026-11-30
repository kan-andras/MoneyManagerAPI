const express = require('express');
const router = express.Router();
var db = require('../utils/database.js');
const { tokencheck } = require('../utils/jwt.js');
const { admincheck } = require('../utils/jwt.js');

const PUBLIC_TABLES = (process.env.PUBLIC_TABLES || '').split(',').map(table => table.trim()).filter(Boolean);

/*Public Endpoints */
router.get('/public/:table', (req, res)=>{
    let table = req.params.table;

    if (!PUBLIC_TABLES.includes(table)){
        return res.status(403).json({error: 'A táblához való hozzáférés tilos.'});
    }

    db.query(`SELECT * FROM ${table}`, (err, results)=>{
        if(err){
            return res.status(500).json({error: 'Database query error: ' + err.message});
        }
        else{
            return res.status(200).json(results);
        }
    })

    
})

router.get('/public/:table/:id', (req, res) =>{
    let table = req.params.table;
    let ID = req.params.id;

    if (!PUBLIC_TABLES.includes(table)){
        return res.status(403).json({error: 'A táblához való hozzáférés tilos.'});
    }

    db.query(`SELECT * FROM ${table} where ID = ?`, [ID], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

router.get('/public/:table/:field/:value', (req, res) =>{
    let table = req.params.table;
    let field = req.params.field;
    let value = req.params.value;

    if (!PUBLIC_TABLES.includes(table)){
        return res.status(403).json({error: 'A táblához való hozzáférés tilos.'});
    }

    db.query(`SELECT * FROM ${table} where ${field} = ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

router.get('/public/:table/:field/:operator/:value', (req, res) =>{
    let table = req.params.table;
    let field = req.params.field;
    let operator = getOps(req.params.operator);
    let value = req.params.value;
    if (operator === 'LIKE' || operator === 'NOT LIKE'){
        value = '%' + req.params.value + '%';
    }

    if (!PUBLIC_TABLES.includes(table)){
        return res.status(403).json({error: 'A táblához való hozzáférés tilos.'});
    }

    db.query(`SELECT * FROM ${table} where ${field} ${operator} ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

/* Private endpoints */
// SELECT ALL RECORDS FROM A TABLE
router.get('/:table', tokencheck, (req, res) =>{
    let table = req.params.table;

    db.query(`SELECT * FROM ${table}`, (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error'})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

// SELECT ALL RECORDS FROM A TABLE
router.get('/:table', tokencheck, (req, res) =>{
    let table = req.params.table;

    db.query(`SELECT * FROM ${table}`, (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error'})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

// SELECT A SPECIFIC RECORS BY ID FROM A TABLE
router.get('/:table/:id', tokencheck, (req, res) =>{
    let table = req.params.table;
    let ID = req.params.id;

    db.query(`SELECT * FROM ${table} where ID = ?`, [ID], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

//SELECT RECORDS FROM A TABLE WHERE A SPECIFIC FIELD MATCHES A VALUE
router.get('/:table/:field/:value', tokencheck, (req, res) =>{
    let table = req.params.table;
    let field = req.params.field;
    let value = req.params.value;
    db.query(`SELECT * FROM ${table} where ${field} = ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

router.get('/:table/:field/:operator/:value', tokencheck, (req, res) =>{
    let table = req.params.table;
    let field = req.params.field;
    let operator = getOps(req.params.operator);
    let value = req.params.value;
    if (operator === 'LIKE' || operator === 'NOT LIKE'){
        value = '%' + req.params.value + '%';
    }

    db.query(`SELECT * FROM ${table} where ${field} ${operator} ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

// ADD NEW RECORD TO A TABLE
router.post('/:table', tokencheck, (req, res) =>{
    let table = req.params.table;
    let data = req.body;

    let fields = Object.keys(data).join(', ');
    let values = "'" +Object.values(data).join("', '") + "'";

    db.query(`INSERT INTO ${table} (${fields}) VALUES (${values})`, (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(201).json({message: 'Sikeres adatfelvétel!', id: results.insertId});
        }
    });
});

//UPDATE RECORDS FROM A TABLE
router.patch('/:table/:id', tokencheck, (req, res) =>{
    let table = req.params.table;
    let id = req.params.id;
    let data = req.body;

    let updates = Object.entries(data).map(([key, value]) => `${key} = '${value}'`).join(', ');

    db.query(`UPDATE ${table} SET ${updates} WHERE ID = ?`,[id], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json({message: 'Minden adat sikeresen frissítve!', affectedRows: results.affectedRows});
        }
    });
});

//UPDATE id specific value
router.patch('/:table/:field/:value', tokencheck, (req, res) =>{
   let table = req.params.table;
    let field = req.params.field;
    let value = req.params.value;
    let data = req.body;
    let updates = Object.entries(data).map(([key, value]) => `${key} = '${value}'`).join(', ');

    db.query(`UPDATE ${table} SET ${updates} WHERE ${field} = ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    }); 
})

router.patch('/:table/:field/:operator/:value', tokencheck, (req, res) =>{
   let table = req.params.table;
    let field = req.params.field;
    let operator = getOps(req.params.operator);
    let value = req.params.value;
    if (operator === 'LIKE' || operator === 'NOT LIKE'){
        value = '%' + req.params.value + '%';
    }
    let data = req.body;
    let updates = Object.entries(data).map(([key, value]) => `${key} = '${value}'`).join(', ');

    db.query(`UPDATE ${table} SET ${updates} WHERE ${field} ${operator} ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    }); 
})

//DELETE ALL RECORDS FROM A TABLE
router.delete('/:table', tokencheck, admincheck, (req, res) =>{
    let table = req.params.table;

    db.query(`DELETE FROM ${table}`, (err, _results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json({message: 'Minden adat sikeresen törölve!'});
        }
    });
});

//DELETE A SPECIFIC RECORD BY ID FROM A TABLE
router.delete('/:table/:id', tokencheck, (req, res) =>{
    let table = req.params.table;
    let ID = req.params.id;

    db.query(`DELETE FROM ${table} WHERE ID = ?`, [ID], (err, _results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json({message: 'Minden adat sikeresen törölve!'});
        }
    });
});

router.delete('/:table/:field/:value', tokencheck, (req, res) =>{
    let table = req.params.table;
    let field = req.params.field;
    let value = req.params.value;
    db.query(`DELETE FROM ${table} where ${field} = ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

router.delete('/:table/:field/:operator/:value', tokencheck, (req, res) =>{
    let table = req.params.table;
    let field = req.params.field;
    let operator = getOps(req.params.operator);
    let value = req.params.value;
    if (operator === 'LIKE' || operator === 'NOT LIKE'){
        value = '%' + req.params.value + '%';
    }
    db.query(`DELETE FROM ${table} where ${field} ${operator} ?`, [value], (err, results) =>{
        if (err){
            return res.status(500).json({ error: 'Database query error: ' + err.message})
        }
        else{
            return res.status(200).json(results);
        }
    });
});

function getOps(op){
    switch (op){
        case 'eq':
            return '=';
        case 'lt':
            return '<';
        case 'gt':
            return '>';
        case 'lte':
            return '<=';
        case 'gte':
            return '>=';
        case 'ne':
            return '<>';
        case 'like':
            return 'LIKE';
        case 'nlk':
            return 'NOT LIKE';
        case 'nt':
            return 'NOT';
        default:
            throw new Error('Invalid operator')
    }
}
module.exports = router;