const express = require('express');
const multer = require('multer');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const uploadDir = path.join(__dirname, '../uploads');


if(!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir, {recursive: true});
};

const storage = multer.diskStorage({
    fileFilter: function (req, file, cb){
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'image/tiff', 'image/gif'];
        const extname = allowedTypes.includes(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.includes(file.mimetype);
        if (extname || mimetype) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type'), false);
        }
    },
    destination: function ( req, file, cd){
        cd(null, uploadDir);
    },
    filename: function ( req, file, cb){
        file.originalname = file.originalname.replace(/\s+/g, '-');
        const name = path.parse(file.originalname).name;
        const ext = path.extname(file.originalname);
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2.8);

        cb(null, name + '_' + timestamp + "_" + randomString + ext);
    }
});

const upload = multer({
    storage:storage,
    limits:{
        fileSize: 5 * 1024 * 1024, //5mb limit
    },
    fileFilter: function (req, file, cb){
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'image/tiff', 'image/gif'];
        if (allowedTypes.includes(file.mimetype)){
            cb(null, true);
        } else {
            cb(new Error('Invalid file type'), false);
        }
    }
});

router.post('/upload', upload.single('file'), (req, res) => {
    if(!req.file){
        return res.status(400).json({error: 'No file uploaded'});
    }
    res.status(200).json({
        message: 'File uploaded successfully',
        originalname: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        path: req.file.path
    })
});

router.get('/download/:filename', (req, res) => {
    const filename = req.params.filename;
    const filepath = path.join(uploadDir, filename);
    res.download(filepath, filename, (err) => {
        if(err){
            console.error('Error downloading file:', err);
            res.status(500).json({error: 'Error downloading file'});
        }
    });
});

// ERROR HANDLING
router.use((err, req, res, next) => {
 
    // Multer errors
    if (err instanceof multer.MulterError) {
 
        // File too large
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
                error: 'FILE_TOO_LARGE',
                message: 'Maximum file size is 5 MB'
            });
        }

        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(413).json({
                error: 'LIMIT_UNEXPECTED_FILE',
                message: 'Unexpected file field'
            });
        }
 
        return res.status(400).json({
            error: err.code,
            message: err.message
        });
    }
 
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(413).json({
                error: 'LIMIT_UNEXPECTED_FILE',
                message: 'Unexpected file field'
            });
        }
    // Other upload errors
    if (err) {
        return res.status(400).json({
            error: 'UPLOAD_ERROR',
            message: err.message
        });
    }
 
    next();
});


module.exports = router;