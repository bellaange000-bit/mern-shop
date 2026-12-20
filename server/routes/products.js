const router = require('express').Router();
const Product = require('../models/Product');
const auth = require('../middleware/auth');

// Lecture + recherche par mot-clé (q), catégorie, prix
router.get('/', async (req, res, next) => {
  try {
    const { q, category, min, max } = req.query;
    const filter = {};
    if (q) {
      const safe = q.split('').filter((c) => /[a-z0-9 ]/i.test(c) || c.charCodeAt(0) > 127).join('');
      filter.name = { $regex: safe, $options: 'i' };
    }
    if (category) filter.category = category;
    if (min || max) filter.price = { ...(min && { $gte: Number(min) }), ...(max && { $lte: Number(max) }) };
    res.json(await Product.find(filter).sort({ createdAt: -1 }));
  } catch (e) { next(e); }
});

router.get('/categories', async (req, res, next) => {
  try { res.json(await Product.distinct('category')); } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Produit introuvable' });
    res.json(p);
  } catch (e) { next(e); }
});

router.post('/', auth, async (req, res, next) => {
  try { res.status(201).json(await Product.create(req.body)); } catch (e) { next(e); }
});

router.put('/:id', auth, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ message: 'Produit introuvable' });
    res.json(p);
  } catch (e) { next(e); }
});

router.delete('/:id', auth, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ message: 'Produit introuvable' });
    res.json({ message: 'Produit supprimé' });
  } catch (e) { next(e); }
});

module.exports = router;
