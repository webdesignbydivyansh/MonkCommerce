const express = require('express');
const router = express.Router();
const controller = require('../controllers/couponsController');

router.post('/', controller.createCoupon);
router.get('/', controller.getAllCoupons);
router.get('/:id', controller.getCouponById);
router.put('/:id', controller.updateCouponById);
router.delete('/:id', controller.deleteCouponById);

module.exports = router;