var jwt = require('jsonwebtoken');

require('dotenv').config({path: __dirname + '/../.env'});
function generateToken(payload){
    const singOption = {
        expiresIn: process.env.JWT_EXPIRES_IN
    }
    return jwt.sign(payload, process.env.JWT_SECRET, singOption)
}

function verifyToken(token){
    return jwt.verify(token, process.env.JWT_SECRET);
}

function tokencheck(req, res, next){
    let authHeader = req.headers['authorization'];
    let token = authHeader && authHeader.split(' ')[1];

    if (!token){
        return res.status(403).json({error: 'No token provided!'});
    }

    try{
        const decoded = verifyToken(token);
        req.user = decoded;
        next();
    }
    catch(err){
        return res.status(401).json({error: 'Invalid token!'});
    }
}

function admincheck(req, res, next){
    let authHeader = req.headers['authorization'];
    let token = authHeader && authHeader.split(' ')[1];

    if (!token){
        return res.status(403).json({error: 'No token provided!'});
    }

    try{
        const decoded = verifyToken(token);
        req.user = decoded;
        if(req.user.role !== 'admin'){
            return res.status(403).json({error: 'Access denied!'});
        }
        next();
    }
    catch(err){
        return res.status(401).json({error: 'Invalid token!'});
    }
}
module.exports = {
    generateToken,
    verifyToken,
    tokencheck,
    admincheck
}