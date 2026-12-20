require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const colorBox = (label, c) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="' + c + '"/><text x="150" y="108" font-size="26" text-anchor="middle" fill="#fff" font-family="sans-serif">' + label + '</text></svg>');
const items = [
  ['Casque audio', 'Casque Bluetooth, 30h d autonomie', 35000, 'Électronique', '#6366f1'],
  ['Clavier mécanique', 'Clavier AZERTY rétroéclairé', 28000, 'Électronique', '#0ea5e9'],
  ['Souris sans fil', 'Souris ergonomique 2.4 GHz', 9000, 'Électronique', '#14b8a6'],
  ['T-shirt coton', 'T-shirt unisexe 100 % coton', 6500, 'Mode', '#ec4899'],
  ['Sac à dos', 'Sac 25 L pour ordinateur 15 pouces', 18000, 'Mode', '#f59e0b'],
  ['Bouteille isotherme', 'Inox 750 ml, 24h au froid', 7500, 'Maison', '#10b981'],
  ['Lampe de bureau', 'LED réglable, USB', 12000, 'Maison', '#8b5cf6'],
  ['Carnet de notes', 'Carnet A5 192 pages', 2500, 'Papeterie', '#ef4444']
].map(([name, description, price, category, c]) => ({ name, description, price, category, stock: 20, image: colorBox(name, c) }));
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  await Product.deleteMany({});
  await Product.insertMany(items);
  console.log(items.length + ' produits insérés');
  process.exit(0);
}).catch((e) => { console.error(e.message); process.exit(1); });
