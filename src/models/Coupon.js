const mongoose = require('mongoose');
const { Schema } = mongoose;

const GenericDetails = { type: Schema.Types.Mixed, required: true };

const couponSchema = new Schema({
code: { type: String, required: true, unique: true },
type: { type: String, enum: ['cart-wise', 'product-wise', 'bxgy'], required: true },
details: GenericDetails,
active: { type: Boolean, default: true },
start_date: { type: Date },
end_date: { type: Date },
metadata: { type: Schema.Types.Mixed }
}, { timestamps: true });

module.exports = mongoose.model('Coupon', couponSchema);