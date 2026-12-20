const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const auth = require('../middleware/auth');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) return res.status(400).json({ message: 'Nom, email et mot de passe (6 caractères min.) requis' });
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email déjà utilisé' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return res.status(401).json({ message: 'Identifiants incorrects' });
    res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) { next(e); }
});

// Déconnexion : le JWT est sans état, le client supprime son token
router.post('/logout', auth, (req, res) => res.json({ message: 'Déconnecté' }));

router.get('/me', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('name email');
    res.json(user);
  } catch (e) { next(e); }
});

// Réinitialisation du mot de passe (le jeton serait envoyé par email en production)
router.post('/forgot-password', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
    const out = { message: 'Si le compte existe, un lien de réinitialisation a été généré' };
    if (user) {
      user.resetToken = crypto.randomBytes(20).toString('hex');
      user.resetExpires = Date.now() + 3600000;
      await user.save();
      if (process.env.NODE_ENV !== 'production') out.devToken = user.resetToken;
    }
    res.json(out);
  } catch (e) { next(e); }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await User.findOne({ resetToken: token, resetExpires: { $gt: Date.now() } });
    if (!user || !password || password.length < 6) return res.status(400).json({ message: 'Jeton invalide ou mot de passe trop court' });
    user.password = await bcrypt.hash(password, 10);
    user.resetToken = undefined; user.resetExpires = undefined;
    await user.save();
    res.json({ message: 'Mot de passe modifié' });
  } catch (e) { next(e); }
});

module.exports = router;
