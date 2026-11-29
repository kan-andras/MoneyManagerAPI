const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

router.get('/test', async (req, res) => {
    try{
        await transporter.verify();
        console.log('SMTP sikeresen csatlakozott!');
    }
    catch(err){
        console.error('Error verifying SMTP connection:', err);
    }
});


router.post('/send', async (req, res) => {
    const { to, subject, text, html } = req.body;

    try{
        const info = await transporter.sendMail({
            from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM}>`,
            to: to,
            subject: subject,
            text: text,
            html: html,
        });
        console.log('Email sikeresen elküldtük:', info.messageId);
        console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    }
    catch(err){
        console.error('Error sending email:', err);
    }
});

module.exports = router;