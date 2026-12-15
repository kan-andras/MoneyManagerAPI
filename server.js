/* Money Manager API

Modules: cors, express, dotenv, sha1, multer, jsonwebtoken, mysql, nodemon

REST API endpoints:
CRUD operations for users, accounts, transactions, and categories.

------------------------------------------------------------------------------------
Read operations:
--api/auth
--api/wallets
--api/categories
--api/transactions
--api/reccurring
--api/transfers
--api/statistics
--api/calendar

* MIDDLEWARES:
 * CORS - Enable Cross-Origin Resource Sharing for all routes.
 * Express JSON Parser - Parse incoming request bodies in JSON format.
 * Express URL extended Parser - Parse incoming request bodies with URL-encoded data.
 * Token Authentication - Verify the presence and validity of a token in the request headers for protected routes.
*/

require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const authRoutes = require("./modules/auth_ops");
const walletRoutes = require("./modules/wallets_ops");
const categoryRoutes = require("./modules/categories_ops");
const transactionRoutes = require("./modules/transactions_ops");
const reccurringRoutes = require("./modules/reccurring_ops");
const transferRoutes = require("./modules/transfers_ops");
const statisticsRoutes = require("./modules/statistics_ops");
const calendarRoutes = require("./modules/calendar_ops");
const tableRoutes = require("./modules/tables_ops");
const emailRoutes = require("./modules/email_ops");

app.get('/', (req, res) => {
    res.status(200).json({ message: 'Welcome to the Money Manager API!' });
});

app.use('/uploads', express.static('uploads')); // Serve static files from the 'uploads' directory

//Route handlers
app.use('/api/auth', authRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/reccurring', reccurringRoutes);
app.use('/api/recurring-transactions', reccurringRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/email', emailRoutes);

app.listen(process.env.APP_PORT, () =>{
    console.log(`Server is running on port http://localhost:${process.env.APP_PORT}`)
})