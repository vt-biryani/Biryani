import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Minus, Plus, ShoppingBag } from 'lucide-react'
import { supabase } from './lib/supabase'

type MenuItem = { id: number; name: string; category: string; price: number; tag?: string; available: boolean }
type CartLine = MenuItem & { quantity: number }

export default function QrMenu() {
  const table = new URLSearchParams(window.location.search).get('table') || ''
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [cart, setCart] = useState<CartLine[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [success, setSuccess] = useState('')
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart])
  const tax = Math.round(subtotal * 0.05)
  const categories = [...new Set(menu.map(item => item.category))]

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setError('Menu service is not configured.'); setLoading(false); return }
      const { data, error: fetchError } = await supabase.rpc('get_public_menu')
      if (!active) return
      if (fetchError) setError('Menu abhi load nahi ho pa raha. Please staff ko batayein.')
      else setMenu((Array.isArray(data) ? data : []) as MenuItem[])
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [])

  function change(id: number, amount: number) {
    setCart(current => {
      const found = current.find(item => item.id === id)
      if (!found && amount > 0) {
        const item = menu.find(row => row.id === id)
        return item ? [...current, { ...item, quantity: 1 }] : current
      }
      return current.map(item => item.id === id ? { ...item, quantity: item.quantity + amount } : item).filter(item => item.quantity > 0)
    })
  }

  async function placeOrder() {
    if (!cart.length || sending) return
    setSending(true); setError('')
    const { data, error: submitError } = await supabase!.rpc('submit_qr_order', {
      p_table_id: table,
      p_items: cart.map(item => ({ id: item.id, quantity: item.quantity })),
      p_customer_name: customerName.trim() || null
    })
    setSending(false)
    if (submitError) { setError(submitError.message.includes('TABLE') ? 'Table QR invalid hai. Staff se help lein.' : 'Order submit nahi hua. Please dobara try karein.'); return }
    setSuccess(typeof data?.id === 'string' ? data.id : 'Order received')
    setCart([])
  }

  return <main className="qr-menu-page">
    <header className="qr-menu-header"><div className="qr-brand-mark">MRK</div><div><span>FRESHLY MADE · SERVED WITH LOVE</span><h1>MRK Biryani</h1><p>Digital menu</p></div></header>
    <section className="qr-table-banner"><span>YOUR TABLE</span><strong>{table || 'Table not identified'}</strong><small>Scan · Select your favourites · Place order</small></section>
    {success ? <section className="qr-success"><CheckCircle2 size={42}/><h2>Order received!</h2><p>Your order <b>{success}</b> has been sent to our kitchen.</p><p>Please pay at the counter. Our team will serve you shortly.</p><button onClick={() => setSuccess('')}>Place another order</button></section> : <>
      <div className="qr-menu-intro"><div><span>OUR MENU</span><h2>What are you craving?</h2></div><span className="qr-open-label">● Taking orders</span></div>
      {loading ? <div className="qr-loading">Loading delicious options…</div> : error && !menu.length ? <div className="qr-error">{error}</div> : categories.map(category => <section className="qr-category" key={category}><h3>{category}</h3><div className="qr-item-list">{menu.filter(item => item.category === category && item.available).map(item => {
        const quantity = cart.find(line => line.id === item.id)?.quantity ?? 0
        return <article className="qr-food-item" key={item.id}><div className="qr-food-emoji">{category === 'Biryani' ? '🍛' : category === 'Starters' ? '🍗' : category === 'Desserts' ? '🍮' : category === 'Beverages' ? '🥤' : '🍽️'}</div><div className="qr-food-details"><b>{item.name}</b>{item.tag && <small>{item.tag}</small>}<strong>₹{item.price}</strong></div><div className="qr-qty">{quantity ? <><button onClick={() => change(item.id, -1)} aria-label="Decrease"><Minus size={15}/></button><b>{quantity}</b><button onClick={() => change(item.id, 1)} aria-label="Increase"><Plus size={15}/></button></> : <button onClick={() => change(item.id, 1)} aria-label="Add item"><Plus size={17}/></button>}</div></article>
      })}</div></section>)}
      {menu.length === 0 && !loading && !error && <div className="qr-error">Menu abhi available nahi hai. Please staff ko batayein.</div>}
      {cart.length > 0 && <section className="qr-cart"><div className="qr-cart-head"><ShoppingBag size={19}/><b>Your order</b><span>{cart.reduce((n,item)=>n+item.quantity,0)} items</span></div>{cart.map(item => <div className="qr-cart-line" key={item.id}><span>{item.quantity} × {item.name}</span><b>₹{item.quantity*item.price}</b></div>)}<label>Your name (optional)<input value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="Name for the order"/></label><div className="qr-cart-total"><span>Subtotal</span><b>₹{subtotal}</b></div><div className="qr-cart-total qr-tax"><span>Estimated GST (5%)</span><b>₹{tax}</b></div><div className="qr-cart-total qr-grand"><span>Total to pay at counter</span><b>₹{subtotal+tax}</b></div>{error && <p className="qr-error">{error}</p>}<button className="qr-place-order" disabled={sending || !table.startsWith('T-') } onClick={() => void placeOrder()}>{sending ? 'Sending order…' : 'Place order · ₹'+(subtotal+tax)}</button><small>Payment is made at the counter. No online payment is collected.</small></section>}
    </>}
    <footer className="qr-menu-footer">Thank you for dining with MRK Biryani ❤️</footer>
  </main>
}
