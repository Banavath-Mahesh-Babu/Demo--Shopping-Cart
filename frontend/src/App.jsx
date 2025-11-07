import React, { useEffect, useMemo, useState } from 'react'

const API = import.meta.env.VITE_API || 'http://localhost:4000'

async function api(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) {
    let msg = 'Request failed'
    try { const j = await res.json(); msg = j.error || msg } catch { }
    throw new Error(msg)
  }
  return res.json()
}

function useProducts() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  useEffect(() => {
    (async () => {
      try {
        const j = await api('/api/products')
        setData(j)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])
  return { data, loading, error }
}

// runtime image helper: prefer the DB image; fall back to local placeholder
function imageFor(item) {
  if (!item) return '/assets/placeholder.svg'
  if (item.image && String(item.image).trim()) return item.image
  return '/assets/placeholder.svg' // fallback only to local placeholder
}

function useCart() {
  const [cart, setCart] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const refresh = async () => {
    setLoading(true)
    try {
      const j = await api('/api/cart')
      setCart(j)
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { refresh() }, [])
  const add = async (productId, qty = 1) => { await api('/api/cart', { method: 'POST', body: JSON.stringify({ productId, qty }) }); await refresh() }
  const remove = async (id) => { await api(`/api/cart/${id}`, { method: 'DELETE' }); await refresh() }
  const update = async (id, qty) => { await api(`/api/cart/${id}`, { method: 'PUT', body: JSON.stringify({ qty }) }); await refresh() }
  return { cart, loading, error, refresh, add, remove, update }
}

function ProductCard({ p, onAdd, adding }) {
  // compute an example "original" price to show a discount UI (for demo)
  const rrp = Math.max(p.price + Math.round(p.price * 0.25), p.price + 100)
  const discount = Math.round(((rrp - p.price) / rrp) * 100)
  return (
    <article className="card">
      <div className="card-media">
        <img className="img" src={imageFor(p)} alt={p.name} onError={(e) => { e.currentTarget.src = '/assets/placeholder.svg'; e.currentTarget.onerror = null }} />
      </div>

      <div className="content">
        <h4 className="product-title">{p.name}</h4>
        <div className="sku small">SKU: #{p.id}</div>

        <div className="price-block">
          <div className="now-price">₹{p.price.toLocaleString()}</div>
          <div className="meta">
            <div className="old-price"><del>₹{rrp.toLocaleString()}</del></div>
            <div className="discount-badge">Save ₹{(rrp - p.price).toLocaleString()} • {discount}% off</div>
          </div>
        </div>

        <div className="card-actions">
          <button onClick={() => onAdd(p, 1)} disabled={!!adding}>{adding ? 'Adding…' : 'Add to Cart'}</button>
        </div>
      </div>
    </article>
  )
}

function ProductsGrid({ onAdd, addingIds }) {
  const { data, loading, error } = useProducts()
  if (loading) return <div>Loading products…</div>
  if (error) return <div style={{ color: 'tomato' }}>Error: {error}</div>
  return (
    <div className="grid">
      {data.map(p => <ProductCard key={p.id} p={p} onAdd={onAdd} adding={addingIds && addingIds.has(p.id)} />)}
    </div>
  )
}

function Cart({ cart, onRemove, onUpdate, onClose, drawer }) {
  return (
    <aside className={drawer ? 'cart cart-drawer' : 'cart'}>
      {drawer && (
        <div className="drawer-header">
          <strong>Your Cart</strong>
        </div>
      )}

      {!drawer && <h3>Your Cart</h3>}

      {cart.items.length === 0 && <div className="small">Your cart is empty.</div>}
      {cart.items.map(it => (
        <div className="cart-item" key={it.id}>
          <img src={imageFor(it)} width="56" height="56" style={{ borderRadius: 8, objectFit: 'cover' }} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = imageFor({ name: it.name }); }} />
          <div className="cart-desc">
            <div style={{ fontWeight: 700 }}>{it.name}</div>
            <div className="small">ID: #{it.productId} · ₹{it.price}</div>
          </div>
          <div className="qty-controls">
            <button className="ghost" onClick={() => onUpdate(it.id, Math.max(1, it.qty - 1))}>-</button>
            <input type="number" min="1" value={it.qty} onChange={(e) => onUpdate(it.id, Math.max(1, parseInt(e.target.value || '1', 10)))} />
            <button className="ghost" onClick={() => onUpdate(it.id, it.qty + 1)}>+</button>
          </div>
          <div style={{ fontWeight: 700 }}>₹{it.lineTotal}</div>
          <button
            className="ghost remove"
            onClick={async () => {
              try {
                await onRemove(it.id)
              } catch (e) {
                // show user-friendly feedback when delete fails
                try { window.alert(`Failed to remove item: ${e.message || e}`) } catch (_) { /* ignore */ }
              }
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <div className="summary">
        <div>Total</div>
        <div style={{ fontWeight: 800 }}>₹{cart.total}</div>
      </div>
    </aside>
  )
}

function CheckoutModal({ open, onClose, onSubmit, receipt }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open) { setName(''); setEmail(''); setError(null); setSubmitting(false); }
  }, [open])

  if (!open) return null
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {!receipt ? (
          <>
            <h3>Checkout</h3>
            <div className="formrow">
              <label className="small">Name</label>
              <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div className="formrow">
              <label className="small">Email</label>
              <input className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            {error && <div style={{ color: 'tomato', marginTop: 8 }}>{error}</div>}
            <div className="row" style={{ marginTop: 12 }}>
              <button onClick={onClose} className="ghost">Cancel</button>
              <button disabled={submitting} onClick={async () => {
                setSubmitting(true); setError(null);
                try { await onSubmit({ name, email }) } catch (e) { setError(e.message) } finally { setSubmitting(false) }
              }}>{submitting ? 'Submitting…' : 'Pay (Mock)'}</button>
            </div>
          </>
        ) : (
          <>
            <h3>Receipt</h3>
            <div className="small">Receipt ID: {receipt.receiptId}</div>
            <div className="small">Time: {new Date(receipt.timestamp).toLocaleString()}</div>
            <div className="summary" style={{ marginTop: 12 }}>
              <div>Total Paid</div>
              <div style={{ fontWeight: 800 }}>₹{receipt.total}</div>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button onClick={onClose}>Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const { cart, add, remove, update, loading: cartLoading, error: cartError } = useCart()
  const [addingIds, setAddingIds] = useState(() => new Set())
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [page, setPage] = useState(() => (typeof window !== 'undefined' ? (window.location.hash.replace('#', '') || '/') : '/'))
  const [cartPulse, setCartPulse] = useState(false)

  const beginCheckout = () => { setCheckoutOpen(true); setReceipt(null) }
  const doCheckout = async ({ name, email }) => {
    if (!name || !email) throw new Error('Please fill name and email')
    const r = await api('/api/checkout', { method: 'POST', body: JSON.stringify({ name, email }) })
    setReceipt(r)
  }

  // wrap add so we can animate the cart icon when an item is added
  const [toastOpen, setToastOpen] = useState(false)
  const [toastItem, setToastItem] = useState(null)

  const handleAdd = async (product, qty = 1) => {
    if (!product || !product.id) return
    // add to the in-progress set so buttons can be disabled
    setAddingIds(prev => {
      const s = new Set(prev)
      s.add(product.id)
      return s
    })
    try {
      await add(product.id, qty)
      setCartPulse(true)
      setToastItem(product)
      setToastOpen(true)
      try { window.alert(`${product.name} added to cart`) } catch (e) { /* ignore */ }
      // auto-dismiss toast
      window.setTimeout(() => setToastOpen(false), 2400)
      window.setTimeout(() => setCartPulse(false), 420)
    } catch (e) {
      try { window.alert(`Failed to add to cart: ${e.message || e}`) } catch (_) { }
    } finally {
      setAddingIds(prev => {
        const s = new Set(prev)
        s.delete(product.id)
        return s
      })
    }
  }

  useEffect(() => {
    const onHash = () => setPage(window.location.hash.replace('#', '') || '/')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = (path) => { window.location.hash = path }

  return (
    <div className="container">
      <header className="header">
        <div>
          <div className="brand">Vibe Commerce</div>
          <div className="subtitle small">Modern goods — checkout for demos</div>
        </div>
        <div className="toolbar">
          <div className="cart-summary">
            <button
              className="cart-btn"
              onClick={() => navigate('/cart')}
              aria-label={`Cart, ${cart.items.length} items`}
            >
              <span className="cart-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6 6H4V4h2v2zm0 0h12l-1.2 6.01A2 2 0 0114.84 14H9.16a2 2 0 01-1.96-1.99L6 6z" fill="currentColor" opacity="0.9" />
                  <path d="M7 18a1 1 0 100 2 1 1 0 000-2zm10 0a1 1 0 100 2 1 1 0 000-2z" fill="currentColor" />
                </svg>
                <span className="cart-badge">{cart.items.length}</span>
              </span>
            </button>
            {/* Checkout moved to cart page */}
          </div>
        </div>
      </header>

      <main className="layout">
        {page === '/cart' ? (
          <div>
            <h3>Your Cart</h3>
            {cartLoading ? <div>Loading cart…</div> : cartError ? <div style={{ color: 'tomato' }}>Error: {cartError}</div> : <Cart cart={cart} onRemove={remove} onUpdate={update} />}
            <div style={{ marginTop: 12 }}>
              <button className="cta" onClick={() => setCheckoutOpen(true)}>Proceed to Checkout</button>
              <button className="ghost" style={{ marginLeft: 12 }} onClick={() => navigate('/')}>Continue Shopping</button>
            </div>
            {/* Empty-cart centered popup when cart has no items */}
            {!cartLoading && cart.items.length === 0 && (
              <div className="modal-backdrop" onClick={() => navigate('/')}>
                <div className="add-popup" onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#071025', padding: 18, borderRadius: 12, maxWidth: 520, margin: '0 auto' }}>
                  <img src="/assets/empty-cart.svg" alt="empty cart" width="96" height="96" style={{ borderRadius: 8, objectFit: 'cover' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>Your cart is empty</div>
                    <div className="small" style={{ marginTop: 6 }}>Continue shopping to add items to your cart.</div>
                    <div style={{ marginTop: 12 }}>
                      <button className="cta" onClick={() => navigate('/')}>Continue Shopping</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="hero">
              <div>
                <h2>Discover curated apparel & accessories</h2>
              </div>
              {/* hero image served from /public/assets (Vite serves public at root) */}
              <img className="hero-image" src="/assets/Home.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.onerror = null }} />
            </div>
            <section>
              <h3>Products</h3>
              <ProductsGrid onAdd={handleAdd} addingIds={addingIds} />
            </section>
          </div>
        )}
      </main>

      {/* Add-to-cart popup (centered) */}
      {toastOpen && toastItem && (
        <div className="modal-backdrop" onClick={() => setToastOpen(false)}>
          <div className="add-popup" onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#0f1724', padding: 16, borderRadius: 12, boxShadow: '0 8px 30px rgba(2,6,23,0.6)', maxWidth: 520, margin: '0 auto' }}>
            <img src={imageFor(toastItem)} alt={toastItem.name} width="72" height="72" style={{ borderRadius: 8, objectFit: 'cover' }} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/assets/placeholder.svg' }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{toastItem.name}</div>
              <div className="small" style={{ marginTop: 4 }}>Added to cart · ₹{toastItem.price}</div>
              <div style={{ marginTop: 12 }}>
                <button className="cta" onClick={() => { setToastOpen(false); navigate('/cart') }}>View Cart</button>
                <button className="ghost" style={{ marginLeft: 12 }} onClick={() => setToastOpen(false)}>Continue</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onSubmit={doCheckout}
        receipt={receipt}
      />
      {/* Footer removed per request */}
    </div>
  )
}
