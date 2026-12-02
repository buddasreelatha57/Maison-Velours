import { useEffect, useState } from 'react'
import './App.css'

const looks = ['Noir Gala', 'Rose Aurora', 'Midnight Silk', 'Nude Halo']
const shades = [
  ['Rouge Éternel', '#a30f26'],
  ['Rose Satin', '#d9577f'],
  ['Plum Noir', '#5b1636'],
  ['Terracotta', '#b5654f'],
  ['Berry Lacquer', '#8b1e5a'],
]

const emptyCart = { items: [], count: 0, total: 0 }
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

function getCartId() {
  const storageKey = 'maison-velours-cart-id'
  let cartId = window.localStorage.getItem(storageKey)
  if (!cartId) {
    cartId = window.crypto.randomUUID()
    window.localStorage.setItem(storageKey, cartId)
  }
  return cartId
}

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Cart-Id': getCartId(),
      ...options.headers,
    },
  })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'The request could not be completed.')
  }
  return data
}

function App() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState(emptyCart)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([request('/products'), request('/cart')])
      .then(([productData, cartData]) => {
        if (!active) return
        setProducts(productData.products)
        setCart(cartData)
        setError('')
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })

    import('./legacyVisual.js').catch((visualError) => {
      console.error('Unable to initialize the Three.js scene.', visualError)
      if (active) {
        setError('The 3D scene could not be loaded. Please refresh to try again.')
      }
    })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [notice])

  async function addToCart(product) {
    try {
      const data = await request('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id }),
      })
      setCart(data.cart)
      setError('')
      setNotice(`${product.name} added to your bag`)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function checkout() {
    setCheckingOut(true)
    try {
      const data = await request('/orders', { method: 'POST' })
      setCart(data.cart)
      setError('')
      setCartOpen(false)
      setNotice(`Order ${data.order.id} placed — thank you.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setCheckingOut(false)
    }
  }

  return (
    <>
      <canvas id="gl" aria-hidden="true" />
      <div className="nogl-msg">
        Your browser could not start 3D graphics. Open this page in a current
        Chrome, Safari or Edge.
      </div>

      <header className="nav">
        <a className="brand" href="#s0">Maison Velours</a>
        <nav className="nav-r" aria-label="Primary">
          <a href="#shop">Collection</a>
          <a href="#looks">Looks</a>
          <a href="#about">About</a>
          <button
            type="button"
            id="bagBtn"
            aria-label={`Shopping bag, ${cart.count} items`}
            onClick={() => setCartOpen(true)}
          >
            Bag (<span id="bagN">{cart.count}</span>)
          </button>
        </nav>
      </header>

      <div className="dots" id="dots" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <i key={index} />)}
      </div>
      <div className="cue" id="cue">Scroll</div>

      <main>
        <section className="sec" id="s0" data-i="0">
          <div className="panel" data-at="0">
            <p className="eyebrow">Haute couleur</p>
            <h1><span>Maison</span>Velours</h1>
            <p>
              Luxury colour, sculpted in light. Twist the Rouge Éternel and
              watch the whole collection come to life.
            </p>
            <div className="row">
              <a className="btn solid" href="#shop">Shop the collection</a>
              <a className="btn" href="#looks">See the look</a>
            </div>
          </div>
        </section>

        <section className="sec" data-i="1">
          <div className="panel" data-at="1">
            <p className="eyebrow">Skin Veil · Serum foundation</p>
            <h2>Skin that looks <em>lit from within.</em></h2>
            <p>
              A featherlight serum foundation with a soft-focus finish. One
              pump covers the whole face, and the hyaluronic base keeps it
              supple all day.
            </p>
            <ul className="specs">
              <li>30 ml</li><li>40 shades</li><li>SPF 20</li>
            </ul>
          </div>
        </section>

        <section className="sec" data-i="2">
          <div className="panel" data-at="2">
            <p className="eyebrow">Poudre d&apos;Or · Silk finishing powder</p>
            <h2>A mirror, a mood, <em>a halo of gold.</em></h2>
            <p>
              Micro-milled silk powder pressed in a quilted pan. The hinged
              gold compact opens onto a full-size mirror.
            </p>
            <ul className="specs">
              <li>9 g</li><li>Refillable</li><li>Weightless matte</li>
            </ul>
          </div>
        </section>

        <section className="sec" data-i="3">
          <div className="panel" data-at="3">
            <p className="eyebrow">Pinceau Nuage · Cloud blush brush</p>
            <h2>Colour, swept on <em>like weather.</em></h2>
            <p>
              Hand-tied soft bristles pick up exactly enough pigment and
              release it in one airy stroke. No streaks, no edges.
            </p>
            <ul className="specs">
              <li>Vegan fibre</li><li>Lacquered handle</li><li>Brass ferrule</li>
            </ul>
          </div>
        </section>

        <section className="sec" data-i="4">
          <div className="panel" data-at="4">
            <p className="eyebrow">The ritual</p>
            <h2>Four formulas. <em>One transformation.</em></h2>
            <p>
              Keep scrolling. The collection dissolves into pure pigment and
              begins to take the shape of a face.
            </p>
          </div>
        </section>

        <section className="sec" data-i="5">
          <div className="panel" data-at="5">
            <p className="eyebrow">Becoming</p>
            <h2>Colour finds <em>its face.</em></h2>
            <p>
              Foundation for the canvas, powder for the glow, blush for the
              flush, rouge to finish. Gold dust settles on the lids.
            </p>
          </div>
        </section>

        <section className="sec" id="looks" data-i="6">
          <div className="panel" data-at="6">
            <p className="eyebrow">The Velours look</p>
            <h2>Choose <em>your look.</em></h2>
            <p>
              Four finished faces built from the formulas you just met. Pick
              one and the portrait repaints itself.
            </p>
            <div className="looks" id="looks-list" role="group" aria-label="Looks">
              {looks.map((look, index) => (
                <button
                  className={`chip${index === 0 ? ' on' : ''}`}
                  data-look={index}
                  key={look}
                  type="button"
                >
                  {look}
                </button>
              ))}
            </div>
            <p className="label">Rouge shade</p>
            <div className="swatches" id="swatches" role="group" aria-label="Rouge shade">
              {shades.map(([name, color], index) => (
                <button
                  aria-label={name}
                  className={`sw${index === 0 ? ' on' : ''}`}
                  data-sh={index}
                  key={name}
                  style={{ backgroundColor: color }}
                  title={name}
                  type="button"
                />
              ))}
            </div>
            <p className="hint">Move your pointer across the portrait to turn the head.</p>
          </div>
        </section>
      </main>

      <section aria-labelledby="collection-title" className="collection-section" id="shop">
        <p className="eyebrow">The collection</p>
        <h2 id="collection-title">A little <em>velours,</em> every day.</h2>
        <p className="collection-intro">
          Considered colour and beautiful essentials, made to become part of your ritual.
        </p>
        <div className="shop" id="shopGrid">
          {products.map((product) => (
            <article className="item" key={product.id}>
              <div className="product-image" style={{ backgroundColor: product.color }}>
                <img
                  alt={product.name}
                  decoding="async"
                  loading="lazy"
                  src={product.image}
                />
              </div>
              <span className="kind">{product.category}</span>
              <h3>{product.name}</h3>
              <p className="item-description">{product.description}</p>
              <div className="item-purchase">
                <span className="price">{currency.format(product.price)}</span>
                <button
                  className="btn"
                  onClick={() => addToCart(product)}
                  type="button"
                >
                  Add to bag
                </button>
              </div>
            </article>
          ))}
        </div>
        {error && <p className="api-error" role="alert">{error}</p>}
      </section>

      <section aria-labelledby="about-title" className="about-section" id="about">
        <div className="about-story">
          <p className="eyebrow">A note from the maison</p>
          <h2 id="about-title">Beauty, with <em>a softer touch.</em></h2>
          <p>
            Maison Velours is an imagined house of colour inspired by the
            quiet luxury of getting ready for yourself. We pair expressive
            pigments with thoughtful textures, so every formula feels as
            lovely as it looks.
          </p>
        </div>
        <div className="about-values">
          <article>
            <span>01</span>
            <h3>Colour with feeling</h3>
            <p>Nuanced shades designed to be worn your way, every day.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Made for the ritual</h3>
            <p>Beautiful textures that make a few quiet moments feel special.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Always your own</h3>
            <p>Soft essentials and statement colour, made to mix and match.</p>
          </article>
        </div>
      </section>

      <footer className="site-footer" id="footer">
        <a className="footer-brand" href="#s0">Maison Velours</a>
        <p className="footer-note">A fictional beauty house, created for the love of colour.</p>
        <nav aria-label="Footer" className="footer-links">
          <a href="#shop">Shop</a>
          <a href="#about">About</a>
          <a href="#looks">The looks</a>
          <a href="mailto:bonjour@maisonvelours.example">Contact</a>
        </nav>
        <div className="fine">
          <span>© {new Date().getFullYear()} Maison Velours. All rights reserved.</span>
          <span>Dreamed in Paris · Crafted in WebGL</span>
        </div>
      </footer>

      <div className={`toast${notice ? ' on' : ''}`} id="toast" role="status" aria-live="polite">
        {notice}
      </div>

      {cartOpen && (
        <div className="cart-overlay" onClick={() => setCartOpen(false)}>
          <section
            aria-labelledby="cart-title"
            aria-modal="true"
            className="cart-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button
              aria-label="Close shopping bag"
              className="cart-close"
              onClick={() => setCartOpen(false)}
              type="button"
            >
              ×
            </button>
            <p className="eyebrow">Your selection</p>
            <h2 id="cart-title">The shopping bag</h2>
            {error && <p className="api-error" role="alert">{error}</p>}
            {cart.items.length === 0 ? (
              <p className="cart-empty">Your bag is empty. Find a new favourite below.</p>
            ) : (
              <>
                <ul className="cart-items">
                  {cart.items.map((item) => (
                    <li key={item.productId}>
                      <span>{item.name} <small>× {item.quantity}</small></span>
                      <span>{currency.format(item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <p className="cart-total">
                  <span>Total</span><strong>{currency.format(cart.total)}</strong>
                </p>
                <button
                  className="btn solid"
                  disabled={checkingOut}
                  onClick={checkout}
                  type="button"
                >
                  {checkingOut ? 'Placing order…' : 'Place order'}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  )
}

export default App
