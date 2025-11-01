function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

function buildCartMap(cart) {
    const map = new Map();
    for (const it of cart.items) {
        const pid = String(it.product_id);
        const existing = map.get(pid) || { product_id: it.product_id, quantity: 0, price: it.price };
        existing.quantity += (it.quantity || 0);
        existing.price = it.price;
        map.set(pid, existing);
    }
    return map;
}

function cartTotal(cart) {
    return cart.items.reduce((s, it) => s + (it.price * (it.quantity || 0)), 0);
}

exports.calculateDiscountForCoupon = (coupon, cart) => {
    if (coupon.start_date && (new Date(coupon.start_date) > new Date())) return 0;
    if (coupon.end_date && (new Date(coupon.end_date) < new Date())) return 0;
    if (!coupon.active) return 0;
    if (coupon.type === 'cart-wise') return calcCartWise(coupon.details, cart);
    if (coupon.type === 'product-wise') return calcProductWise(coupon.details, cart);
    if (coupon.type === 'bxgy') return calcBxGy(coupon.details, cart);
    throw new Error('unsupported coupon type');
};

exports.applyCouponToCart = (coupon, cart) => {
    const cloned = deepClone(cart);
    cloned.items = cloned.items.map(it => ({ ...it, total_discount: 0 }));
    if (coupon.type === 'cart-wise') return applyCartWise(coupon.details, cloned);
    if (coupon.type === 'product-wise') return applyProductWise(coupon.details, cloned);
    if (coupon.type === 'bxgy') return applyBxGy(coupon.details, cloned);
    throw new Error('unsupported coupon type');
};

function calcCartWise(details, cart) {
    const total = cartTotal(cart);
    const threshold = details.threshold || 0;
    if (total <= threshold) return 0;
    const dt = details.discount || 0;
    const dtype = details.discount_type || 'percent';
    if (dtype === 'percent') return Math.round((dt / 100) * total * 100) / 100;
    return Math.min(dt, total);
}

function applyCartWise(details, cart) {
    const discount = calcCartWise(details, cart);
    if (discount <= 0) return { items: cart.items, total_price: cartTotal(cart), total_discount: 0, final_price: cartTotal(cart) };
    const total = cartTotal(cart);
    for (const it of cart.items) {
        const line = it.price * it.quantity;
        const share = line / total;
        it.total_discount = Math.round(discount * share * 100) / 100;
    }
    const totalDiscount = cart.items.reduce((s, it) => s + (it.total_discount || 0), 0);
    const finalPrice = Math.round((total - totalDiscount) * 100) / 100;
    return { items: cart.items, total_price: total, total_discount: totalDiscount, final_price: finalPrice };
}

function calcProductWise(details, cart) {
    const pid = String(details.product_id);
    const dtype = details.discount_type || 'percent';
    let discount = 0;
    for (const it of cart.items) {
        if (String(it.product_id) === pid) {
            if (dtype === 'percent') discount += (details.discount / 100) * it.price * it.quantity;
            else discount += Math.min(details.discount * it.quantity, it.price * it.quantity);
        }
    }
    return Math.round(discount * 100) / 100;
}

function applyProductWise(details, cart) {
    const pid = String(details.product_id);
    const dtype = details.discount_type || 'percent';
    for (const it of cart.items) {
        if (String(it.product_id) === pid) {
            if (dtype === 'percent') it.total_discount = Math.round((details.discount / 100) * it.price * it.quantity * 100) / 100;
            else it.total_discount = Math.round(Math.min(details.discount * it.quantity, it.price * it.quantity) * 100) / 100;
        }
    }
    const total = cartTotal(cart);
    const totalDiscount = cart.items.reduce((s, it) => s + (it.total_discount || 0), 0);
    const finalPrice = Math.round((total - totalDiscount) * 100) / 100;
    return { items: cart.items, total_price: total, total_discount: totalDiscount, final_price: finalPrice };
}

function calcBxGy(details, cart) {
    const map = buildCartMap(cart);
    let totalApplicationsPossible = Infinity;
    const buyList = details.buy_products || [];
    if (buyList.length === 0) return 0;
    let totalBuyUnits = 0;
    for (const bp of buyList) {
        const inCart = map.get(String(bp.product_id));
        if (inCart) totalBuyUnits += Math.floor(inCart.quantity / (bp.quantity || 1));
    }
    totalApplicationsPossible = totalBuyUnits;
    const repLimit = details.repetition_limit || Infinity;
    totalApplicationsPossible = Math.min(totalApplicationsPossible, repLimit);

    if (totalApplicationsPossible <= 0) return 0;

    const getList = details.get_products || [];
    let totalGetUnitsAvailable = 0;
    for (const gp of getList) {
        const inCart = map.get(String(gp.product_id));
        if (inCart) totalGetUnitsAvailable += Math.floor(inCart.quantity / (gp.quantity || 1));
    }
    const getUnitsPerApp = getList.reduce((s, g) => s + (g.quantity || 1), 0);
    if (getUnitsPerApp === 0) return 0;
    const maxByGetSide = Math.floor(totalGetUnitsAvailable / getUnitsPerApp);
    const finalApplications = Math.min(totalApplicationsPossible, maxByGetSide);
    if (finalApplications <= 0) return 0;

    let discount = 0;
    for (const gp of getList) {
        const inCart = map.get(String(gp.product_id));
        if (inCart) {
            const freeUnits = Math.min(inCart.quantity, gp.quantity * finalApplications);
            discount += freeUnits * inCart.price;
        }
    }
    return Math.round(discount * 100) / 100;
}

function applyBxGy(details, cart) {
    const map = buildCartMap(cart);
    const buyList = details.buy_products || [];
    let totalBuyUnits = 0;
    for (const bp of buyList) {
        const inCart = map.get(String(bp.product_id));
        if (inCart) totalBuyUnits += Math.floor(inCart.quantity / (bp.quantity || 1));
    }
    let totalApplicationsPossible = Math.min(totalBuyUnits, details.repetition_limit || Infinity);
    const getList = details.get_products || [];
    const getUnitsPerApp = getList.reduce((s, g) => s + (g.quantity || 1), 0);
    if (getUnitsPerApp === 0) return { items: cart.items, total_price: cartTotal(cart), total_discount: 0, final_price: cartTotal(cart) };
    let totalGetUnitsAvailable = 0;
    for (const gp of getList) {
        const inCart = map.get(String(gp.product_id));
        if (inCart) totalGetUnitsAvailable += Math.floor(inCart.quantity / (gp.quantity || 1));
    }
    const maxByGetSide = Math.floor(totalGetUnitsAvailable / getUnitsPerApp);
    const finalApplications = Math.min(totalApplicationsPossible, maxByGetSide);
    if (finalApplications <= 0) return { items: cart.items, total_price: cartTotal(cart), total_discount: 0, final_price: cartTotal(cart) };

    const freeByPid = new Map();
    for (const gp of getList) {
        freeByPid.set(String(gp.product_id), (freeByPid.get(String(gp.product_id)) || 0) + gp.quantity * finalApplications);
    }

    for (const it of cart.items) {
        const pid = String(it.product_id);
        const freeQty = Math.min(it.quantity, freeByPid.get(pid) || 0);
        it.total_discount = Math.round((freeQty * it.price) * 100) / 100;
    }
    const total = cartTotal(cart);
    const totalDiscount = cart.items.reduce((s, it) => s + (it.total_discount || 0), 0);
    const finalPrice = Math.round((total - totalDiscount) * 100) / 100;
    return { items: cart.items, total_price: total, total_discount: totalDiscount, final_price: finalPrice };
}