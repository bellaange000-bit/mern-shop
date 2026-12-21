import React, { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';

const fmt = (n) => n.toLocaleString('fr-FR') + ' FCFA';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [view, setView] = useState('shop');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [cart, setCart] = useState({ items: [] });
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let stale = false; // ignore les réponses obsolètes (frappe rapide)
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (category) p.set('category', category);
    api('/products?' + p).then((r) => { if (!stale) setProducts(r); }).catch((e) => { if (!stale) setMsg(e.message); });
    return () => { stale = true; };
  }, [q, category]);
  useEffect(() => { api('/products/categories').then(setCategories).catch(() => {}); }, []);
  const loadCart = useCallback(() => { if (token) api('/cart', { token }).then(setCart).catch(() => {}); }, [token]);
  useEffect(loadCart, [loadCart]);

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const onAuth = ({ token, user }) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); setToken(token); setUser(user); setView('shop'); flash('Bienvenue ' + user.name); };
  const logout = async () => { try { await api('/auth/logout', { method: 'POST', token }); } catch (e) {} localStorage.clear(); setToken(null); setUser(null); setCart({ items: [] }); setView('shop'); };

  const add = async (id) => {
    if (!token) { setView('login'); return flash('Connectez-vous pour ajouter au panier'); }
    try { setCart(await api('/cart/items', { method: 'POST', token, body: { productId: id } })); flash('Ajouté au panier'); } catch (e) { flash(e.message); }
  };
  const setQty = async (id, quantity) => setCart(await api('/cart/items/' + id, { method: 'PUT', token, body: { quantity } }));
  const remove = async (id) => setCart(await api('/cart/items/' + id, { method: 'DELETE', token }));
  const loadOrders = () => api('/cart/orders', { token }).then(setOrders).catch(() => {});
  const checkout = async () => {
    try { const r = await api('/cart/checkout', { method: 'POST', token }); setCart({ items: [] }); flash(r.message + ' - total ' + fmt(r.order.total)); setView('orders'); loadOrders(); } catch (e) { flash(e.message); }
  };
  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  const total = cart.items.reduce((s, i) => s + (i.product ? i.product.price * i.quantity : 0), 0);

  return (
    <div>
      <header>
        <h1 onClick={() => setView('shop')}>MERN Shop</h1>
        <nav>
          <button onClick={() => setView('shop')}>Boutique</button>
          {user ? (<>
            <button onClick={() => setView('cart')}>Panier ({count})</button>
            <button onClick={() => { setView('orders'); loadOrders(); }}>Commandes</button>
            <span className="user">{user.name}</span>
            <button className="ghost" onClick={logout}>Déconnexion</button>
          </>) : (<>
            <button onClick={() => setView('login')}>Connexion</button>
            <button onClick={() => setView('register')}>Inscription</button>
          </>)}
        </nav>
      </header>
      {msg && <div className="flash">{msg}</div>}
      <main>
        {view === 'shop' && (<>
          <div className="filters">
            <input placeholder="Rechercher un produit..." value={q} onChange={(e) => setQ(e.target.value)} />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid">
            {products.map((p) => (
              <div className="card" key={p._id}>
                <img src={p.image} alt={p.name} />
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <span className="tag">{p.category}</span>
                <div className="row"><strong>{fmt(p.price)}</strong><button onClick={() => add(p._id)}>Ajouter</button></div>
              </div>
            ))}
            {!products.length && <p>Aucun produit trouvé.</p>}
          </div>
        </>)}
        {view === 'cart' && (
          <div className="panel">
            <h2>Mon panier</h2>
            {!cart.items.length && <p>Votre panier est vide.</p>}
            {cart.items.filter((i) => i.product).map((i) => (
              <div className="line" key={i.product._id}>
                <span>{i.product.name}</span>
                <span><button onClick={() => i.quantity > 1 && setQty(i.product._id, i.quantity - 1)}>-</button> {i.quantity} <button onClick={() => setQty(i.product._id, i.quantity + 1)}>+</button></span>
                <span>{fmt(i.product.price * i.quantity)}</span>
                <button className="ghost" onClick={() => remove(i.product._id)}>Retirer</button>
              </div>
            ))}
            {!!cart.items.length && <div className="row"><strong>Total : {fmt(total)}</strong><button onClick={checkout}>Payer (simulation)</button></div>}
          </div>
        )}
        {view === 'orders' && (
          <div className="panel"><h2>Mes commandes</h2>
            {!orders.length && <p>Aucune commande.</p>}
            {orders.map((o) => (<div className="line" key={o._id}><span>{new Date(o.createdAt).toLocaleString('fr-FR')}</span><span>{o.items.map((i) => i.name + ' x' + i.quantity).join(', ')}</span><strong>{fmt(o.total)}</strong><span className="tag">{o.status}</span></div>))}
          </div>
        )}
        {(view === 'login' || view === 'register') && <AuthForm mode={view} onAuth={onAuth} flash={flash} switchTo={setView} />}
        {view === 'forgot' && <Forgot flash={flash} />}
      </main>
    </div>
  );
}

function AuthForm({ mode, onAuth, flash, switchTo }) {
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { onAuth(await api('/auth/' + mode, { method: 'POST', body: f })); } catch (err) { flash(err.message); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="panel form" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Connexion' : 'Inscription'}</h2>
      {mode === 'register' && <input placeholder="Nom" value={f.name} onChange={set('name')} required />}
      <input type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
      <input type="password" placeholder="Mot de passe (6 caractères min.)" value={f.password} onChange={set('password')} required />
      <button>{mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
      {mode === 'login' && <a href="#" onClick={(e) => { e.preventDefault(); switchTo('forgot'); }}>Mot de passe oublié ?</a>}
    </form>
  );
}

function Forgot({ flash }) {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const ask = async (e) => { e.preventDefault(); const r = await api('/auth/forgot-password', { method: 'POST', body: { email } }); if (r.devToken) setToken(r.devToken); flash(r.message); };
  const reset = async (e) => { e.preventDefault(); try { const r = await api('/auth/reset-password', { method: 'POST', body: { token, password } }); flash(r.message); } catch (err) { flash(err.message); } };
  return (
    <div className="panel form">
      <h2>Mot de passe oublié</h2>
      <form onSubmit={ask}><input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required /><button>Générer un jeton</button></form>
      <form onSubmit={reset}><input placeholder="Jeton" value={token} onChange={(e) => setToken(e.target.value)} required /><input type="password" placeholder="Nouveau mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required /><button>Réinitialiser</button></form>
    </div>
  );
}
