const express = require('express');
const mongoose = require('mongoose');
// const morgan = require('morgan');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');

import connectDB from "./config/db.js";
import requestLogger from './middleware/requestLogger.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

dotenv.config();
const app = express();
// app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(requestLogger);
app.use('/api/coupons', couponRoutes);
connectDB();

const couponRoutes = require('./routes/coupons');
app.use('/coupons', couponRoutes);
app.post('/applicable-coupons', require('./controllers/couponsController').getApplicableCoupons);
app.post('/apply-coupon/:id', require('./controllers/couponsController').applyCouponById);

app.get('/', (req, res) => res.json({ ok: true, message: 'Coupon API' }));

const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/coupons_db', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Mongo connected');
    app.listen(PORT, () => console.log('Server started on port', PORT));
}).catch(err => {
    console.error('Mongo connection error', err);
    process.exit(1);
});

app.use(notFound);
app.use(errorHandler);
