require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connecté' : 'non connecté' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));

// Frontend React construit (client/dist copié dans server/public)
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.get(/^(?!/api).*/, (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

// Gestion des erreurs
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.name === 'ValidationError' ? 400 : 500).json({ message: err.message });
});

const PORT = process.env.PORT || process.env.WEBSITES_PORT || 5000;
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  console.error('MONGODB_URI et JWT_SECRET doivent être définis (variables d environnement)');
  process.exit(1);
}
mongoose.connect(process.env.MONGODB_URI)
  .then(() => { console.log('MongoDB connecté'); app.listen(PORT, () => console.log('Serveur sur le port ' + PORT)); })
  .catch((e) => { console.error('Connexion MongoDB impossible :', e.message); process.exit(1); });
