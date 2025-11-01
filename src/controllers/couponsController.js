const Coupon = require('../models/Coupon');
const engine = require('../utils/couponEngine');

exports.createCoupon = async (req, res) => {
    try {
        const body = req.body;
        if (!body.code) return res.status(400).json({ error: 'coupon code required' });
        const coupon = new Coupon(body);
        await coupon.save();
        res.status(201).json(coupon);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

exports.getAllCoupons = async (req, res) => {
    const coupons = await Coupon.find({});
    res.json(coupons);
};

exports.getCouponById = async (req, res) => {
    const c = await Coupon.findById(req.params.id);
    if (!c) return res.status(404).json({ error: 'not found' });
    res.json(c);
};

exports.updateCouponById = async (req, res) => {
    try {
        const updated = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) return res.status(404).json({ error: 'not found' });
        res.json(updated);
    }
    catch (err) { res.status(500).json({ error: err.message }) }
};

exports.deleteCouponById = async (req, res) => {
    const removed = await Coupon.findByIdAndDelete(req.params.id);
    if (!removed) return res.status(404).json({ error: 'not found' });
    res.json({ ok: true });
};

exports.getApplicableCoupons = async (req, res) => {
    const cart = req.body.cart;
    if (!cart || !Array.isArray(cart.items)) return res.status(400).json({ error: 'cart.items expected' });
    const coupons = await Coupon.find({ active: true });
    const results = [];
    for (const coupon of coupons) {
        try {
            const disc = engine.calculateDiscountForCoupon(coupon, cart);
            if (disc > 0) results.push({ coupon_id: coupon._id, code: coupon.code, type: coupon.type, discount: disc });
        }
        catch (err) {
            console.warn('coupon eval error', coupon._id, err.message);
        }
    }
    res.json({ applicable_coupons: results });
};

exports.applyCouponById = async (req, res) => {
    const cart = req.body.cart;
    if (!cart || !Array.isArray(cart.items)) return res.status(400).json({ error: 'cart.items expected' });
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ error: 'coupon not found' });
    try {
        const updatedCart = engine.applyCouponToCart(coupon, cart);
        res.json({ updated_cart: updatedCart });
    }
    catch (err) {
        res.status(400).json({ error: err.message });
    }
};

