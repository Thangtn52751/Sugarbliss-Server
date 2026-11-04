const fs = require('node:fs');
const path = require('node:path');

const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const out = path.join(__dirname, 'SugarBliss-ERD.drawio');

function cell(id, value, style, attrs, geometry) {
    return `<mxCell id="${id}" value="${esc(value)}" style="${style}" ${attrs}><mxGeometry ${geometry}/></mxCell>`;
}

function entity(id, name, rows, x, y, w, h, note = '') {
    const group = ({ Product: 'catalog', Category: 'catalog', User: 'identity', Order: 'commerce', Voucher: 'commerce', ShippingQuote: 'commerce', SpecialOrder: 'requests', ContactMessage: 'requests' })[name] || 'catalog';
    const colors = {
        catalog: { main: '#0891b2', pale: '#ecfeff', stroke: '#67c7d5', text: '#164e63' },
        identity: { main: '#7c3aed', pale: '#f5f3ff', stroke: '#b4a0f5', text: '#4c1d95' },
        commerce: { main: '#d97706', pale: '#fffbeb', stroke: '#f0bd63', text: '#78350f' },
        requests: { main: '#e11d48', pale: '#fff1f2', stroke: '#f59aaa', text: '#881337' },
    }[group];
    const heading = `<b style="font-size:16px">${esc(name)}</b><br><font style="font-size:9px;letter-spacing:1px">SUGARBLISS · COLLECTION</font>`;
    const body = rows.map((row, index) => {
        const match = row.match(/^([^:]{1,72}):\s*(.*)$/);
        let content = esc(row);
        if (match) {
            const [, key, rawValue] = match;
            const badges = [];
            let value = rawValue;
            if (/\(PK\)/i.test(value)) { badges.push('<b style="color:#fff;background:#dc2626;padding:1px 4px;border-radius:3px;font-size:9px">PK</b>'); value = value.replace(/\s*\(PK\)/ig, ''); }
            if (/\(unique\)|\bunique\b/i.test(value)) badges.push('<b style="color:#1d4ed8;background:#dbeafe;padding:1px 4px;border-radius:3px;font-size:9px">UQ</b>');
            if (/\bref\b|\brefs\b/i.test(value)) badges.push('<b style="color:#047857;background:#d1fae5;padding:1px 4px;border-radius:3px;font-size:9px">REF</b>');
            content = `<b style="color:#25364a">${esc(key)}</b>: ${badges.length ? `${badges.join(' ')} ` : ''}<span style="color:#526274">${esc(value)}</span>`;
        }
        return `<tr><td align="left" style="border-bottom:1px solid #edf1f5;padding:5px 9px;background:${index % 2 ? '#ffffff' : colors.pale};">${content}</td></tr>`;
    }).join('');
    const caption = note ? `<tr><td align="left" style="padding:6px 9px;background:${colors.pale};color:#64748b;font-size:10px;font-style:italic">${esc(note)}</td></tr>` : '';
    const value = `<table cellpadding="0" cellspacing="0" style="width:100%;font-family:Arial,sans-serif;font-size:12px;color:#243447;"><tr><td align="left" style="padding:10px 9px;background:${colors.main};color:#ffffff;">${heading}</td></tr>${caption}${body}</table>`;
    return cell(id, value, `rounded=1;arcSize=10;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=${colors.stroke};strokeWidth=1.6;align=left;verticalAlign=top;spacing=0;shadow=1;`, 'vertex="1" parent="1"', `x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"`);
}

function note(id, value, x, y, w, h, fill = '#fff2cc') {
    return cell(id, value, `rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=#e9c46a;strokeWidth=1.2;align=left;verticalAlign=middle;spacing=12;fontSize=12;fontColor=#475569;shadow=1;`, 'vertex="1" parent="1"', `x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"`);
}

function edge(id, source, target, label, manyStart = false, manyEnd = true, dashed = false) {
    const start = manyStart ? 'ERmany' : 'ERone';
    const end = manyEnd ? 'ERmany' : 'ERone';
    const color = id.includes('user') || id.includes('review') ? '#8b5cf6' : id.includes('voucher') || id.includes('quote') ? '#d97706' : id.includes('cat') ? '#0891b2' : '#64748b';
    let style = `edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;startArrow=${start};startFill=0;endArrow=${end};endFill=0;strokeColor=${color};strokeWidth=1.5;fontSize=11;fontColor=#334155;labelBackgroundColor=#ffffff;`;
    if (dashed) style += 'dashed=1;';
    return `<mxCell id="${id}" value="${esc(label)}" style="${style}" edge="1" parent="1" source="${source}" target="${target}"><mxGeometry relative="1" as="geometry"/></mxCell>`;
}

function page(name, width, height, contents) {
    return `<diagram id="${esc(name.toLowerCase().replace(/\s+/g, '-'))}" name="${esc(name)}"><mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${width}" pageHeight="${height}" background="#f8fafc" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${contents}</root></mxGraphModel></diagram>`;
}

const overview = [
    entity('cat', 'Category', ['_id: ObjectId (PK)', 'name: String', 'slug: String (unique)', 'timestamps'], 40, 80, 250, 175),
    entity('product', 'Product', ['_id: ObjectId (PK)', 'name, slug (unique), description: String', 'price, stock: Number', 'category: ObjectId (ref Category)', 'images[], ingredients[], allergens[]', 'weightGram, shelfLifeDays: Number', 'featured: Boolean; status: enum', 'reviews[]: embedded Review', 'ratingAverage, reviewCount: Number', 'timestamps'], 380, 60, 345, 360),
    entity('user', 'User', ['_id: ObjectId (PK)', 'name, email (unique), password', 'phone, address, dateOfBirth, avatar', 'favorites[]: Product refs', 'vouchers[]: Voucher refs', 'cart[]: embedded { product ref, quantity }', 'role: customer | admin; isActive: Boolean', 'timestamps'], 40, 430, 300, 305),
    entity('voucher', 'Voucher', ['_id: ObjectId (PK)', 'code: String (unique)', 'type: percent | fixed; value: Number', 'minOrder, maxDiscount: Number', 'startsAt, expiresAt: Date', 'usageLimit, usedCount: Number', 'usageOrders[]: Order refs', 'active, autoAssignOnRegister: Boolean', 'deletedAt: Date; timestamps'], 790, 60, 315, 315),
    entity('order', 'Order', ['_id: ObjectId (PK); orderNumber: String (unique)', 'user: ObjectId (ref User)', 'items[]: embedded lines { product ref, name, quantity, price, image, lineTotal }', 'product: legacy Product ref; productName: String', 'subtotal, shippingFee, discount, total: Number', 'voucher: Voucher ref; voucherCode: String', 'shippingQuote: ShippingQuote ref (unique sparse)', 'payment, shipping, delivery, pickup fields', 'status; orderedOn; timestamps'], 1180, 250, 390, 390),
    entity('quote', 'ShippingQuote', ['_id: ObjectId (PK)', 'user: ObjectId (ref User)', 'quotationId: String; stopIds[]: String', 'pickup, recipient: embedded address', 'fee, cashOnDelivery, specialRequests[]', 'expiresAt: Date; claimedOrder: ObjectId (ref Order)', 'createdAt: Date (TTL: 7 days)'], 790, 560, 315, 260),
    entity('special', 'SpecialOrder', ['_id: ObjectId (PK); requestNumber: String (unique)', 'name, email, phone', 'deliveryOption; address1, address2, city, zipCode', 'orderDetails: String', 'status; adminNote; timestamps'], 380, 620, 345, 235),
    entity('contact', 'ContactMessage', ['_id: ObjectId (PK); ticketNumber: String (unique)', 'name, email, message', 'status; adminNote; timestamps'], 40, 800, 300, 175),
    edge('e-cat-product', 'cat', 'product', 'category: one → many products'),
    edge('e-user-order', 'user', 'order', 'user: one → many orders'),
    edge('e-product-order', 'product', 'order', 'items[].product / product ref', true, true),
    edge('e-voucher-order', 'voucher', 'order', 'voucher / usageOrders[]'),
    edge('e-user-quote', 'user', 'quote', 'user: one → many quotes'),
    edge('e-quote-order', 'quote', 'order', 'shippingQuote / claimedOrder: optional 1:1', false, false),
    edge('e-user-product', 'user', 'product', 'favorites[] + cart[].product', true, true, true),
    edge('e-user-voucher', 'user', 'voucher', 'vouchers[] assigned refs', true, true, true),
    edge('e-user-review', 'user', 'product', 'reviews[].user (embedded on Product)', true, true, true),
    note('note', 'MongoDB collections. Solid lines show ObjectId references; dashed lines show array references. Review, cart, order item, and address records are embedded documents. References are application-managed; MongoDB does not enforce foreign keys.', 790, 850, 780, 115),
].join('');

const productRows = [
    '_id: ObjectId (PK)', 'name: String, required, trim', 'slug: String, lowercase, unique', 'description: String, required',
    'price: Number, min 0', 'images: [String], at least 1', 'category: ObjectId (ref Category), required',
    'stock: Number, safe integer, min 0', 'ingredients: [String]; allergens: [String]', 'weightGram: Number, min 0',
    'shelfLifeDays: Number, min 0', 'featured: Boolean, default false', 'status: active | inactive | out-of-stock',
    'reviews: [Review] (embedded)', 'ratingAverage: Number 0..5', 'reviewCount: Number, min 0', 'createdAt, updatedAt: Date',
    'Review: _id; user: ObjectId (ref User); rating: Number 1..5', 'Review: comment: String (max 1000); images: [String] (max 5)',
    'Review: createdAt, updatedAt: Date',
];
const orderRows = [
    '_id: ObjectId (PK)', 'orderNumber: String, required, unique, indexed', 'user: ObjectId (ref User), required, indexed',
    'product: ObjectId (ref Product), optional legacy single-product ref', 'productName: String, required',
    'items: [OrderItem], required, at least one, subdocument _id disabled', 'OrderItem: product: ObjectId (ref Product); name: String, required',
    'OrderItem: quantity: Number, min 1; price, lineTotal: Number, required, min 0; image: String',
    'subtotal, total: Number, required, min 0; shippingFee, discount: Number, min 0', 'voucherCode: String; voucher: ObjectId (ref Voucher)',
    'shippingProvider, shippingOrderId, shippingRequestId, shippingStatus: String', 'shippingTrackingUrl, shippingError: String; shippingLastEventAt: Date',
    'shippingQuote: ObjectId (ref ShippingQuote), unique sparse', 'shippingBookedFee: Number, min 0',
    'delivery_address, delivery_latitude, delivery_longitude: String', 'delivery_fee: Number; delivery_provider: String', 'lalamove_order_id: String',
    'shippingAddress: { coordinates { lat, lng }, recipientName, phone, address, note }', 'status: In Progress | Delivered | Cancelled | Failed',
    'orderedOn: Date', 'deliveryMethod: configured delivery code', 'pickupStatus: empty | PREPARING | READY_FOR_PICKUP | COLLECTED',
    'pickupReadyEmailStatus: empty | Sending | Sent | Failed', 'pickupReadyEmailAttemptedAt, pickupReadyEmailSentAt: Date',
    'paymentMethod: COD | Bank Transfer | ZaloPay | Visa', 'paymentStatus: Pending | Paid | Refunded | Failed',
    'checkoutKey: String, unique sparse', 'paymentProvider: String', 'paymentTransactionId: String, unique sparse', 'paymentGatewayTransactionId: String',
    'paymentSessionState: empty | Creating | Ready | Unknown | Failed | Expired | Paid', 'paymentUrl, paymentError: String',
    'paymentStartedAt, paymentExpiresAt, paymentFailedAt, paidAt: Date', 'createdAt, updatedAt: Date',
];
const commerce = [
    entity('product-detail', 'Product', productRows, 50, 50, 760, 650, 'Detailed fields; embedded Review shown inline'),
    entity('order-detail', 'Order', orderRows, 850, 50, 900, 1150, 'Detailed fields; OrderItem and shippingAddress are embedded'),
    note('commerce-note', 'Order snapshots preserve item name, price, image, quantity, and line total even if a referenced Product later changes or is removed. Product reference fields are optional in historical order records where indicated.', 850, 1240, 900, 100),
].join('');

const userRows = [
    '_id: ObjectId (PK)', 'name: String, required, trim', 'email: String, required, unique, lowercase, indexed',
    'password: String, required, min length 6, select:false (stored hash)', 'phone, address: String', 'dateOfBirth: Date; avatar: String, default empty',
    'favorites: [ObjectId ref Product]', 'vouchers: [ObjectId ref Voucher]', 'cart: [{ product: ObjectId ref Product, quantity: Number }]',
    'role: customer | admin, default customer', 'isActive: Boolean, default true', 'createdAt, updatedAt: Date',
];
const voucherRows = [
    '_id: ObjectId (PK)', 'code: String, required, unique, uppercase, indexed', 'description: String', 'type: percent | fixed; value: Number, required',
    'minOrder, maxDiscount: Number, default 0', 'startsAt: Date, optional; expiresAt: Date, required', 'usageLimit, usedCount: Number, default 0',
    'usageOrders: [ObjectId ref Order]', 'active: Boolean; autoAssignOnRegister: Boolean', 'deletedAt: Date, null when not deleted', 'createdAt, updatedAt: Date',
];
const quoteRows = [
    '_id: ObjectId (PK)', 'user: ObjectId (ref User), required, indexed', 'quotationId: String, required', 'stopIds: [String]',
    'pickup, recipient: embedded Address (recipientName, phone, address, note, coordinates { lat, lng })',
    'fee: Number, required, min 0; cashOnDelivery: Boolean', 'specialRequests: [String]', 'expiresAt: Date, required',
    'claimedOrder: ObjectId (ref Order), nullable', 'createdAt: Date, TTL index 604800 seconds (7 days)',
];
const specialRows = [
    '_id: ObjectId (PK)', 'requestNumber: String, required, unique, indexed', 'name: String, required, max 120', 'email: String, required, lowercase, indexed',
    'phone: String, required, max 30', 'deliveryOption: pickup | local-delivery | shipping, required', 'address1, address2: String, max 200',
    'city: String, max 100; zipCode: String, max 20', 'orderDetails: String, required, max 3000',
    'status: Pending | Reviewing | Quoted | Approved | Completed | Cancelled, indexed', 'adminNote: String, max 1000', 'createdAt, updatedAt: Date',
];
const contactRows = [
    '_id: ObjectId (PK)', 'ticketNumber: String, required, unique, indexed', 'name: String, required, max 120', 'email: String, required, lowercase, indexed',
    'message: String, required, max 3000', 'status: New | In Progress | Resolved | Closed, indexed', 'adminNote: String, max 1000', 'createdAt, updatedAt: Date',
];
const categoryRows = ['_id: ObjectId (PK)', 'name: String, required, max 80', 'slug: String, required, unique, lowercase', 'createdAt, updatedAt: Date'];
const accountsRequests = [
    entity('user-detail', 'User', userRows, 40, 50, 700, 430, 'Cart entries are embedded; their product field is a reference'),
    entity('voucher-detail', 'Voucher', voucherRows, 800, 50, 650, 420),
    entity('quote-detail', 'ShippingQuote', quoteRows, 40, 550, 700, 390, 'TTL removes expired quote documents after seven days'),
    entity('special-detail', 'SpecialOrder', specialRows, 800, 550, 650, 390, 'Customer request is not linked to a User document'),
    entity('contact-detail', 'ContactMessage', contactRows, 40, 1010, 700, 330, 'Public contact submission; not linked to a User document'),
    entity('category-detail', 'Category', categoryRows, 800, 1010, 650, 210),
    note('reference-note', 'All IDs are MongoDB ObjectIds unless a field is explicitly described otherwise. “ref” indicates a Mongoose reference, not an enforced database foreign key. Subdocuments are stored inside their parent document.', 800, 1270, 650, 100, '#e1f5e1'),
].join('');

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="SugarBliss ERD generator" version="24.7.17" type="device">${page('01 - ERD Overview', 1650, 1050, overview)}${page('02 - Commerce Fields', 1800, 1400, commerce)}${page('03 - Accounts and Requests', 1500, 1450, accountsRequests)}</mxfile>`;
fs.writeFileSync(out, xml, 'utf8');
console.log(`Wrote ${out}`);
