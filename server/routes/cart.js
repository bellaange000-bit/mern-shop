const router = require('express').Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const auth = require('../middleware/auth');

router.use(auth);
const getCart = async (userId) => (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });
const populated = (userId) => Cart.findOne({ user: userId }).populate('items.product');

router.get('/', async (req, res, next) => {
  try { res.json((await populated(req.userId)) || { items: [] }); } catch (e) { next(e); }
});

router.post('/items', async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    if (!(await Product.exists({ _id: productId }))) return res.status(404).json({ message: 'Produit introuvable' });
    const cart = await getCart(req.userId);
    const line = cart.items.find((i) => String(i.product) === productId);
    if (line) line.quantity += Number(quantity); else cart.items.push({ product: productId, quantity: Number(quantity) });
    await cart.save();
    res.json(await populated(req.userId));
  } catch (e) { next(e); }
});

router.put('/items/:productId', async (req, res, next) => {
  try {
    const cart = await getCart(req.userId);
    const line = cart.items.find((i) => String(i.product) === req.params.productId);
    if (!line) return res.status(404).json({ message: 'Article absent du panier' });
    line.quantity = Math.max(1, Number(req.body.quantity));
    await cart.save();
    res.json(await populated(req.userId));
  } catch (e) { next(e); }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await getCart(req.userId);
    cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
    await cart.save();
    res.json(await populated(req.userId));
  } catch (e) { next(e); }
});

// Paiement : création de la commande + confirmation (paiement simulé, sans Stripe/PayPal)
router.post('/checkout', async (req, res, next) => {
  try {
    const cart = await populated(req.userId);
    if (!cart || !cart.items.length) return res.status(400).json({ message: 'Panier vide' });
    const items = cart.items.filter((i) => i.product).map((i) => ({ product: i.product._id, name: i.product.name, price: i.product.price, quantity: i.quantity }));
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const order = await Order.create({ user: req.userId, items, total });
    cart.items = [];
    await cart.save();
    res.status(201).json({ message: 'Commande confirmée', order });
  } catch (e) { next(e); }
});

router.get('/orders', async (req, res, next) => {
  try { res.json(await Order.find({ user: req.userId }).sort({ createdAt: -1 })); } catch (e) { next(e); }
});

module.exports = router;
