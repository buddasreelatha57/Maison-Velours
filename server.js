import { randomUUID } from 'node:crypto'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const port = Number(process.env.PORT) || 3001
const rootDirectory = path.dirname(fileURLToPath(import.meta.url))
const clientBuildDirectory = path.join(rootDirectory, 'client', 'dist')

const products = [
  {
    id: 'rouge-eternel',
    name: 'Rouge Éternel',
    category: 'Satin lipstick',
    price: 3400,
    color: '#b01129',
    image: 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=900&q=85',
    description: 'A satin-soft rouge with a rich, lasting finish.',
  },
  {
    id: 'skin-veil',
    name: 'Skin Veil',
    category: 'Serum foundation',
    price: 5200,
    color: '#d8a47f',
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85',
    description: 'A featherlight veil for a naturally luminous complexion.',
  },
  {
    id: 'poudre-dor',
    name: 'Poudre d’Or',
    category: 'Silk finishing powder',
    price: 6800,
    color: '#e0bd7e',
    image: 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=85',
    description: 'Micro-milled powder that softens and sets with a golden glow.',
  },
  {
    id: 'pinceau-nuage',
    name: 'Pinceau Nuage',
    category: 'Cloud blush brush',
    price: 3900,
    color: '#e8b3ae',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85',
    description: 'An airy, hand-finished brush for effortless colour.',
  },
  {
    id: 'rose-satin',
    name: 'Rose Satin',
    category: 'Cream blush',
    price: 2800,
    color: '#d9577f',
    image: 'https://images.unsplash.com/photo-1596704017254-9b121068fb31?auto=format&fit=crop&w=900&q=85',
    description: 'A fingertip cream blush that melts into a fresh flush.',
  },
  {
    id: 'lumiere-noire',
    name: 'Lumière Noire',
    category: 'Eyeshadow palette',
    price: 4600,
    color: '#76506a',
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=85',
    description: 'Six velvet mattes and luminous metallics for every hour.',
  },
  {
    id: 'eclat-libre',
    name: 'Éclat Libre',
    category: 'Liquid highlighter',
    price: 3100,
    color: '#d7b07b',
    image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=85',
    description: 'A fine, light-catching serum for a candlelit finish.',
  },
  {
    id: 'nuit-velours',
    name: 'Nuit Velours',
    category: 'Lengthening mascara',
    price: 3600,
    color: '#53313c',
    image: 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=900&q=85',
    description: 'Buildable definition with a soft, feathered feel.',
  },
]

const productsById = new Map(products.map((product) => [product.id, product]))
const carts = new Map()
const maxCartIdLength = 128

app.use(express.json({ limit: '10kb' }))

function getCartId(request, response) {
  const cartId = request.get('x-cart-id')
  if (!cartId || cartId.length > maxCartIdLength) {
    response.status(400).json({ error: 'A valid shopping bag ID is required.' })
    return null
  }
  return cartId
}

function getCart(cartId) {
  let cart = carts.get(cartId)
  if (!cart) {
    cart = new Map()
    carts.set(cartId, cart)
  }
  return cart
}

function formatCart(cartId) {
  const cart = getCart(cartId)
  const items = [...cart.entries()].map(([productId, quantity]) => {
    const product = productsById.get(productId)
    return {
      productId,
      name: product.name,
      price: product.price,
      quantity,
    }
  })
  return {
    items,
    count: items.reduce((total, item) => total + item.quantity, 0),
    total: items.reduce((total, item) => total + item.price * item.quantity, 0),
  }
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.get('/api/products', (_request, response) => {
  response.json({ products })
})

app.get('/api/cart', (request, response) => {
  const cartId = getCartId(request, response)
  if (cartId) response.json(formatCart(cartId))
})

app.post('/api/cart/items', (request, response) => {
  const cartId = getCartId(request, response)
  if (!cartId) return

  const product = productsById.get(request.body?.productId)
  if (!product) {
    response.status(400).json({ error: 'Choose a product from the collection.' })
    return
  }

  const cart = getCart(cartId)
  const quantity = cart.get(product.id) || 0
  if (quantity >= 20) {
    response.status(400).json({ error: 'A maximum of 20 of each product can be added.' })
    return
  }
  cart.set(product.id, quantity + 1)
  response.status(201).json({ cart: formatCart(cartId) })
})

app.post('/api/orders', (request, response) => {
  const cartId = getCartId(request, response)
  if (!cartId) return

  const cart = formatCart(cartId)
  if (cart.count === 0) {
    response.status(400).json({ error: 'Add an item to your bag before placing an order.' })
    return
  }

  const order = {
    id: randomUUID().slice(0, 8).toUpperCase(),
    count: cart.count,
    total: cart.total,
  }
  carts.delete(cartId)
  response.status(201).json({ order, cart: formatCart(cartId) })
})

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API endpoint not found.' })
})

app.use(express.static(clientBuildDirectory))

app.listen(port, () => {
  console.log(`Maison Velours server listening on http://localhost:${port}`)
})
