import { useMemo, useState } from 'react'
import {
  Activity, BarChart3, Bell, ChevronDown, CircleHelp, Clock3, CreditCard,
  LayoutDashboard, LogOut, Menu as MenuIcon, Minus, Plus, Search, Settings,
  ShoppingBag, ShoppingCart, Soup, Table2, Trash2, Users, Wallet, X,
} from 'lucide-react'

type MenuItem = { id: number; name: string; category: string; price: number; tag?: string }
type CartLine = MenuItem & { quantity: number }

const menuItems: MenuItem[] = [
  { id: 1, name: 'Chicken Dum Biryani', category: 'Biryani', price: 220, tag: 'Popular' },
  { id: 2, name: 'Chicken Special Biryani', category: 'Biryani', price: 260 },
  { id: 3, name: 'Mutton Dum Biryani', category: 'Biryani', price: 320, tag: 'Chef pick' },
  { id: 4, name: 'Veg Dum Biryani', category: 'Biryani', price: 180 },
  { id: 5, name: 'Chicken 65', category: 'Starters', price: 190 },
  { id: 6, name: 'Paneer Tikka', category: 'Starters', price: 170 },
  { id: 7, name: 'Masala Papad', category: 'Starters', price: 60 },
  { id: 8, name: 'Butter Naan', category: 'Breads', price: 45 },
  { id: 9, name: 'Gulab Jamun', category: 'Desserts', price: 70 },
  { id: 10, name: 'Cold Drink', category: 'Beverages', price: 50 },
  { id: 11, name: 'Sweet Lassi', category: 'Beverages', price: 90 },
  { id: 12, name: 'Family Pack Biryani', category: 'Biryani', price: 650, tag: 'Family' },
]

const categories = ['All items', 'Biryani', 'Starters', 'Breads', 'Desserts', 'Beverages']
const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value)

export default function App({ onSignOut }: { onSignOut: () => void }) {
  const [activeNav, setActiveNav] = useState('Point of sale')
  const [category, setCategory] = useState('All items')
  const [search, setSearch] = useState('')
  const [orderType, setOrderType] = useState<'Dine in' | 'Takeaway'>('Dine in')
  const [payment, setPayment] = useState<'Cash' | 'UPI' | 'Card'>('UPI')
  const [cart, setCart] = useState<CartLine[]>([])
  const [table, setTable] = useState('T-04')
  const [showCheckout, setShowCheckout] = useState(false)
  const [notice, setNotice] = useState('')

  const filtered = useMemo(() => menuItems.filter(item =>
    (category === 'All items' || item.category === category) &&
    item.name.toLowerCase().includes(search.toLowerCase())
  ), [category, search])

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const tax = subtotal * 0.05
  const total = subtotal + tax

  function addItem(item: MenuItem) {
    setCart(current => {
      const found = current.find(line => line.id === item.id)
      return found
        ? current.map(line => line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { ...item, quantity: 1 }]
    })
  }

  function changeQuantity(id: number, amount: number) {
    setCart(current => current.map(line => line.id === id ? { ...line, quantity: line.quantity + amount } : line).filter(line => line.quantity > 0))
  }

  function finishOrder() {
    if (!cart.length) return
    setNotice('Demo order created. Connect Supabase to save real orders and payments.')
    setCart([])
    setShowCheckout(false)
    window.setTimeout(() => setNotice(''), 5000)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">MRK</div>
          <div><strong>MRK Biryani</strong><span>Restaurant workspace</span></div>
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav className="nav-list">
          {[
            { label: 'Point of sale', icon: ShoppingCart },
            { label: 'Dashboard', icon: LayoutDashboard },
            { label: 'Orders', icon: ShoppingBag },
            { label: 'Tables', icon: Table2 },
            { label: 'Kitchen display', icon: Soup },
            { label: 'Menu management', icon: MenuIcon },
            { label: 'Customers', icon: Users },
            { label: 'Reports', icon: BarChart3 },
          ].map(({ label, icon: Icon }) => (
            <button className={activeNav === label ? 'nav-item active' : 'nav-item'} key={label} onClick={() => setActiveNav(label)}>
              <Icon size={18} strokeWidth={1.8} /> <span>{label}</span>
              {label === 'Orders' && <i className="nav-count">4</i>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><Settings size={18} /> <span>Settings</span></button>
          <button className="nav-item"><CircleHelp size={18} /> <span>Help & support</span></button>
          <div className="profile">
            <div className="avatar">A</div>
            <div><strong>Admin</strong><span>Store manager</span></div>
            <button className="logout-button" onClick={onSignOut} aria-label="Sign out"><LogOut size={17} className="logout" /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{activeNav}</strong></div>
          <div className="top-actions"><span className="open-pill"><i /> Store open</span><button className="icon-button"><Bell size={18} /><em /></button><div className="top-date"><Clock3 size={16} /> Today, 19 Dec</div></div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">FRIDAY, DECEMBER 19, 2026</div><h1>{activeNav === 'Point of sale' ? 'Point of sale' : activeNav}</h1><p>Take orders, manage your counter and keep service moving.</p></div>
            <button className="outline-button"><Activity size={16} /> Live overview <span className="live-dot" /></button>
          </div>

          {activeNav !== 'Point of sale' && <div className="placeholder-panel"><div className="placeholder-icon"><BarChart3 /></div><h2>{activeNav}</h2><p>This section is part of the next build phase. Your POS workspace is ready to use as a visual prototype.</p><button className="primary-button" onClick={() => setActiveNav('Point of sale')}>Return to point of sale</button></div>}

          {activeNav === 'Point of sale' && <div className="pos-layout">
            <section className="menu-panel">
              <div className="section-top"><div><h2>Menu</h2><p>Select items to add them to the current order.</p></div><span className="menu-availability"><i /> Menu available</span></div>
              <div className="search-wrap"><Search size={18} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search dishes..." /><kbd>⌘ K</kbd></div>
              <div className="category-tabs">{categories.map(item => <button key={item} className={category === item ? 'category-tab selected' : 'category-tab'} onClick={() => setCategory(item)}>{item}</button>)}</div>
              <div className="menu-grid">{filtered.map(item => <button className="menu-card" key={item.id} onClick={() => addItem(item)}>
                <div className={`food-art food-${item.id % 4}`}><span>{item.category === 'Biryani' ? '🍛' : item.category === 'Starters' ? '🍗' : item.category === 'Breads' ? '🫓' : item.category === 'Desserts' ? '🍮' : '🥤'}</span>{item.tag && <small>{item.tag}</small>}</div>
                <div className="food-info"><strong>{item.name}</strong><div><b>{money(item.price)}</b><span><Plus size={15} /></span></div></div>
              </button>)}</div>
              {!filtered.length && <div className="empty-search">No dishes found. Try another search.</div>}
            </section>

            <section className="order-panel">
              <div className="order-heading"><div><h2>Current order</h2><p>Order # — New order</p></div><button className="clear-button" onClick={() => setCart([])} disabled={!cart.length}><Trash2 size={15} /> Clear</button></div>
              <div className="order-options"><div className="segmented">{(['Dine in', 'Takeaway'] as const).map(type => <button key={type} className={orderType === type ? 'chosen' : ''} onClick={() => setOrderType(type)}>{type}</button>)}</div>{orderType === 'Dine in' && <label className="table-select">Table <select value={table} onChange={event => setTable(event.target.value)}><option>T-01</option><option>T-02</option><option>T-03</option><option>T-04</option><option>T-05</option><option>T-06</option></select><ChevronDown size={14} /></label>}</div>
              <div className="cart-content">{cart.length === 0 ? <div className="empty-cart"><div><ShoppingBag size={25} /></div><strong>Your order is empty</strong><span>Choose a dish from the menu to get started.</span></div> : cart.map(item => <div className="cart-line" key={item.id}><div className="cart-food-icon">🍛</div><div className="cart-line-info"><strong>{item.name}</strong><span>{money(item.price)} each</span><div className="quantity"><button onClick={() => changeQuantity(item.id, -1)}><Minus size={13} /></button><b>{item.quantity}</b><button onClick={() => changeQuantity(item.id, 1)}><Plus size={13} /></button></div></div><strong className="line-total">{money(item.price * item.quantity)}</strong></div>)}</div>
              <div className="bill-summary"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Estimated GST (5%)</span><b>{money(tax)}</b></div><div className="total-row"><strong>Total</strong><strong>{money(total)}</strong></div></div>
              <div className="payment-method"><span>Payment method</span><div>{(['Cash', 'UPI', 'Card'] as const).map(method => <button key={method} className={payment === method ? 'payment-selected' : ''} onClick={() => setPayment(method)}>{method === 'Cash' ? <Wallet size={15} /> : <CreditCard size={15} />}{method}</button>)}</div></div>
              <button className="checkout-button" disabled={!cart.length} onClick={() => setShowCheckout(true)}>Review order <span>{money(total)}</span></button>
              <p className="secure-note">Payments are not processed in this demo.</p>
            </section>
          </div>}
        </div>
      </main>

      {notice && <div className="toast"><span>✓</span>{notice}<button onClick={() => setNotice('')}><X size={15} /></button></div>}
      {showCheckout && <div className="modal-backdrop" onClick={() => setShowCheckout(false)}><div className="checkout-modal" onClick={event => event.stopPropagation()}><button className="modal-close" onClick={() => setShowCheckout(false)}><X /></button><div className="modal-icon"><ShoppingBag /></div><h2>Review your order</h2><p>Check the details before creating this demo order.</p><div className="review-row"><span>Order type</span><b>{orderType}{orderType === 'Dine in' ? ` · ${table}` : ''}</b></div><div className="review-row"><span>Items</span><b>{cart.reduce((sum, item) => sum + item.quantity, 0)}</b></div><div className="review-row"><span>Payment method</span><b>{payment}</b></div><div className="review-total"><span>Total including estimated GST</span><strong>{money(total)}</strong></div><button className="checkout-button" onClick={finishOrder}>Create demo order</button><small>Supabase order storage and payment integration will be added next.</small></div></div>}
    </div>
  )
}
