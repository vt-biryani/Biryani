import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Activity, BarChart3, Bell, ChefHat, ChevronDown, CircleHelp, Clock3, CreditCard,
  LayoutDashboard, LogOut, Menu as MenuIcon, Minus, Plus, Search, Settings,
  ShoppingBag, ShoppingCart, Soup, Table2, Trash2, Users, Wallet, X, Pencil,
  Check, IndianRupee, TrendingUp, Package,
  CircleCheck, CircleAlert, Utensils, RefreshCw, Sparkles, Send, Heart, QrCode
} from 'lucide-react'

type MenuItem = { id: number; name: string; category: string; price: number; tag?: string; available: boolean }
type CartLine = MenuItem & { quantity: number }
type Order = { id: string; createdAt: string; customerName?: string; customerPhone?: string; loyaltyPointsEarned?: number; loyaltyPointsRedeemed?: number; loyaltyDiscount?: number; paymentStatus?: 'Paid' | 'Unpaid'; paidAt?: string; items: CartLine[]; subtotal: number; tax: number; total: number; type: 'Dine in' | 'Takeaway'; table: string; payment: 'Cash' | 'UPI' | 'Card'; status: 'Preparing' | 'Ready' | 'Completed' }
type DiningTable = { id: string; seats: number; status: 'Available' | 'Occupied' | 'Reserved' }
type StockItem = { id: number; name: string; unit: string; quantity: number; minimum: number; costPerUnit: number }
type RecipeLine = { stockItemId: number; quantity: number }
type Expense = { id: string; date: string; category: string; description: string; amount: number; payment: 'Cash' | 'UPI' | 'Card' }
type Supplier = { id: string; name: string; phone: string; business: string; address: string }
type Purchase = { id: string; date: string; supplierId: string; supplierName: string; stockItemId?: number; stockItemName?: string; quantity?: number; amount: number; payment: 'Cash' | 'UPI' | 'Card'; paymentStatus: 'Paid' | 'Pending'; notes: string }

const seedMenu: MenuItem[] = [
  { id: 1, name: 'Chicken Dum Biryani', category: 'Biryani', price: 220, tag: 'Popular', available: true },
  { id: 2, name: 'Chicken Special Biryani', category: 'Biryani', price: 260, available: true },
  { id: 3, name: 'Mutton Dum Biryani', category: 'Biryani', price: 320, tag: 'Chef pick', available: true },
  { id: 4, name: 'Veg Dum Biryani', category: 'Biryani', price: 180, available: true },
  { id: 5, name: 'Chicken 65', category: 'Starters', price: 190, available: true },
  { id: 6, name: 'Paneer Tikka', category: 'Starters', price: 170, available: true },
  { id: 7, name: 'Masala Papad', category: 'Starters', price: 60, available: true },
  { id: 8, name: 'Butter Naan', category: 'Breads', price: 45, available: true },
  { id: 9, name: 'Gulab Jamun', category: 'Desserts', price: 70, available: true },
  { id: 10, name: 'Cold Drink', category: 'Beverages', price: 50, available: true },
  { id: 11, name: 'Sweet Lassi', category: 'Beverages', price: 90, available: true },
  { id: 12, name: 'Family Pack Biryani', category: 'Biryani', price: 650, tag: 'Family', available: true },
]
const seedTables: DiningTable[] = Array.from({ length: 12 }, (_, i) => ({ id: `T-${String(i + 1).padStart(2, '0')}`, seats: i < 4 ? 2 : i < 9 ? 4 : 6, status: 'Available' }))
const categories = ['All items', 'Biryani', 'Starters', 'Breads', 'Desserts', 'Beverages']
const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const readStore = <T,>(key: string, fallback: T): T => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback } catch { return fallback } }
const todayKey = () => new Date().toLocaleDateString('en-CA')

export default function App({ onSignOut }: { onSignOut?: () => void }) {
  const [activeNav, setActiveNav] = useState('Dashboard')
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => readStore('mrk-menu', seedMenu))
  const [orders, setOrders] = useState<Order[]>(() => readStore('mrk-orders', []))
  const [tables, setTables] = useState<DiningTable[]>(() => readStore('mrk-tables', seedTables))
  const [stock, setStock] = useState<StockItem[]>(() => readStore('mrk-stock', []))
  const [recipes, setRecipes] = useState<Record<number, RecipeLine[]>>(() => readStore('mrk-recipes', {}))
  const [expenses, setExpenses] = useState<Expense[]>(() => readStore('mrk-expenses', []))
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => readStore('mrk-suppliers', []))
  const [purchases, setPurchases] = useState<Purchase[]>(() => readStore('mrk-purchases', []))
  const [supplierName, setSupplierName] = useState('')
  const [supplierPhone, setSupplierPhone] = useState('')
  const [supplierBusiness, setSupplierBusiness] = useState('')
  const [supplierAddress, setSupplierAddress] = useState('')
  const [purchaseSupplierId, setPurchaseSupplierId] = useState('')
  const [purchaseStockId, setPurchaseStockId] = useState('')
  const [purchaseQuantity, setPurchaseQuantity] = useState('')
  const [purchaseAmount, setPurchaseAmount] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(todayKey())
  const [purchasePayment, setPurchasePayment] = useState<'Cash' | 'UPI' | 'Card'>('Cash')
  const [purchasePaymentStatus, setPurchasePaymentStatus] = useState<'Paid' | 'Pending'>('Paid')
  const [purchaseNotes, setPurchaseNotes] = useState('')
  const [expenseCategory, setExpenseCategory] = useState('Ingredients')
  const [expenseDescription, setExpenseDescription] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expensePayment, setExpensePayment] = useState<'Cash' | 'UPI' | 'Card'>('Cash')
  const [recipeMenuId, setRecipeMenuId] = useState<number>(() => seedMenu[0]?.id ?? 0)
  const [recipeStockId, setRecipeStockId] = useState<number>(0)
  const [recipeQuantity, setRecipeQuantity] = useState('')
  const [stockName, setStockName] = useState('')
  const [stockUnit, setStockUnit] = useState('kg')
  const [stockQuantity, setStockQuantity] = useState('')
  const [stockMinimum, setStockMinimum] = useState('')
  const [stockCost, setStockCost] = useState('')
  const [category, setCategory] = useState('All items')
  const [search, setSearch] = useState('')
  const [orderType, setOrderType] = useState<'Dine in' | 'Takeaway'>('Dine in')
  const [payment, setPayment] = useState<'Cash' | 'UPI' | 'Card'>('UPI')
  const [cart, setCart] = useState<CartLine[]>([])
  const [table, setTable] = useState('T-01')
  const [showCheckout, setShowCheckout] = useState(false)
  const [checkoutCustomerName, setCheckoutCustomerName] = useState('')
  const [checkoutCustomerPhone, setCheckoutCustomerPhone] = useState('')
  const [checkoutRedeemPoints, setCheckoutRedeemPoints] = useState('0')
  const [selectedReceipt, setSelectedReceipt] = useState<Order | null>(null)
  const [notice, setNotice] = useState('')
  const [qrOrderNotices, setQrOrderNotices] = useState<Order[]>([])
  const [kitchenNow, setKitchenNow] = useState(() => Date.now())
  const [menuModal, setMenuModal] = useState(false)
  const [editing, setEditing] = useState<MenuItem | null>(null)
  const [draftName, setDraftName] = useState('')
  const [draftCategory, setDraftCategory] = useState('Biryani')
  const [draftPrice, setDraftPrice] = useState('220')
  const [draftTag, setDraftTag] = useState('')
  const [reportRange, setReportRange] = useState('Today')
  const [dashboardRange, setDashboardRange] = useState('7 days')
  const [orderFilter, setOrderFilter] = useState('All')
  const [tableOrdersFilter, setTableOrdersFilter] = useState('')
  const [orderSearch, setOrderSearch] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiChat, setAiChat] = useState<{ role: 'assistant' | 'customer'; text: string; picks?: MenuItem[] }[]>([{ role: 'assistant', text: 'Namaste! 👋 I’m your MRK food guide. Tell me your budget, spice preference, veg/non-veg choice or mood — I’ll suggest something delicious from our menu.' }])

  useEffect(() => {
    if (activeNav !== 'Kitchen display') return
    const timer = window.setInterval(() => setKitchenNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [activeNav])
  useEffect(() => { localStorage.setItem('mrk-menu', JSON.stringify(menuItems)) }, [menuItems])
  useEffect(() => { localStorage.setItem('mrk-orders', JSON.stringify(orders)) }, [orders])
  useEffect(() => {
    const syncQrOrders = (event: Event) => {
      const newOrders = (event as CustomEvent<Order[]>).detail || []
      setOrders(readStore('mrk-orders', []))
      if (newOrders.length) {
        setQrOrderNotices(current => [...newOrders.slice().reverse(), ...current].filter((order, index, all) => all.findIndex(item => item.id === order.id) === index).slice(0, 8))
        setTables(current => current.map(row => newOrders.some(order => order.table === row.id && order.status !== 'Completed') ? { ...row, status: 'Occupied' } : row))
      }
    }
    window.addEventListener('mrk-workspace-orders-updated', syncQrOrders)
    return () => window.removeEventListener('mrk-workspace-orders-updated', syncQrOrders)
  }, [])
  useEffect(() => { localStorage.setItem('mrk-tables', JSON.stringify(tables)) }, [tables])
  useEffect(() => { localStorage.setItem('mrk-stock', JSON.stringify(stock)) }, [stock])
  useEffect(() => { localStorage.setItem('mrk-recipes', JSON.stringify(recipes)) }, [recipes])
  useEffect(() => { localStorage.setItem('mrk-expenses', JSON.stringify(expenses)) }, [expenses])
  useEffect(() => { localStorage.setItem('mrk-suppliers', JSON.stringify(suppliers)) }, [suppliers])
  useEffect(() => { localStorage.setItem('mrk-purchases', JSON.stringify(purchases)) }, [purchases])

  const filtered = useMemo(() => menuItems.filter(item => item.available && (category === 'All items' || item.category === category) && item.name.toLowerCase().includes(search.toLowerCase())), [menuItems, category, search])
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const tax = Math.round(subtotal * 0.05)
  const todayOrders = orders.filter(order => order.createdAt.slice(0, 10) === todayKey())
  const todaySales = todayOrders.reduce((sum, order) => sum + order.total, 0)
  const customerProfiles = useMemo(() => {
    const grouped = new Map<string, { name: string; phone: string; orders: Order[] }>()
    orders.forEach(order => {
      const phone = (order.customerPhone ?? '').replace(/\D/g, '').slice(-10)
      if (!phone) return
      const current = grouped.get(phone) ?? { name: order.customerName?.trim() || 'Guest', phone, orders: [] }
      if (current.name === 'Guest' && order.customerName?.trim()) current.name = order.customerName.trim()
      current.orders.push(order)
      grouped.set(phone, current)
    })
    return [...grouped.values()].map(customer => ({ ...customer, visits: customer.orders.length, spend: customer.orders.reduce((sum, order) => sum + order.total, 0), pointsEarned: customer.orders.reduce((sum, order) => sum + (order.loyaltyPointsEarned ?? Math.floor(order.subtotal / 100)), 0), pointsRedeemed: customer.orders.reduce((sum, order) => sum + (order.loyaltyPointsRedeemed ?? 0), 0), pointsBalance: customer.orders.reduce((sum, order) => sum + (order.loyaltyPointsEarned ?? Math.floor(order.subtotal / 100)) - (order.loyaltyPointsRedeemed ?? 0), 0), lastVisit: customer.orders.map(order => order.createdAt).sort().slice(-1)[0] ?? '' })).sort((a,b) => b.spend - a.spend)
  }, [orders])
  const loyaltyCustomer = customerProfiles.find(customer => customer.phone === checkoutCustomerPhone.replace(/\D/g, '').slice(-10))
  const availableLoyaltyPoints = loyaltyCustomer ? Math.max(0, loyaltyCustomer.pointsBalance) : 0
  const redeemPoints = Math.min(availableLoyaltyPoints, Math.max(0, Math.floor(Number(checkoutRedeemPoints) || 0)))
  const loyaltyDiscount = Math.min(subtotal + tax, redeemPoints)
  const total = subtotal + tax - loyaltyDiscount
  const todayItems = todayOrders.reduce((sum, order) => sum + order.items.reduce((n, item) => n + item.quantity, 0), 0)
  const pendingOrders = orders.filter(order => order.status !== 'Completed')
  const visibleOrders = orders.filter(order => {
    const query = orderSearch.trim().toLowerCase()
    const matchesSearch = !query || [order.id, order.table, order.customerName ?? '', order.customerPhone ?? '', order.payment, order.type, ...order.items.map(item => item.name)].some(value => value.toLowerCase().includes(query))
    return matchesSearch && (orderFilter === 'All' || order.status === orderFilter) && (!tableOrdersFilter || (order.type === 'Dine in' && order.table === tableOrdersFilter))
  })
  const reportOrders = reportRange === 'Today' ? todayOrders : reportRange === '7 days' ? orders.filter(o => Date.now() - new Date(o.createdAt).getTime() < 7 * 86400000) : orders
  const reportSales = reportOrders.reduce((sum, order) => sum + order.total, 0)
  const paidReportOrders = reportOrders.filter(order => order.paymentStatus === 'Paid')
  const collectedTotal = paidReportOrders.reduce((sum, order) => sum + order.total, 0)
  const pendingCollection = reportOrders.filter(order => order.paymentStatus !== 'Paid').reduce((sum, order) => sum + order.total, 0)
  const paymentBreakdown = (['Cash', 'UPI', 'Card'] as const).map(method => ({ method, amount: paidReportOrders.filter(order => order.payment === method).reduce((sum, order) => sum + order.total, 0), count: paidReportOrders.filter(order => order.payment === method).length }))
  const reportExpenses = expenses.filter(expense => reportRange === 'Today' ? expense.date === todayKey() : reportRange === '7 days' ? Date.now() - new Date(expense.date + 'T00:00:00').getTime() < 7 * 86400000 : true).sort((a, b) => b.date.localeCompare(a.date))
  const expenseTotal = reportExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const cashAfterExpenses = collectedTotal - expenseTotal
  const purchaseTotal = purchases.reduce((sum, purchase) => sum + purchase.amount, 0)
  const pendingSupplierPayments = purchases.filter(purchase => purchase.paymentStatus === 'Pending').reduce((sum, purchase) => sum + purchase.amount, 0)
  const paidPurchases = purchases.filter(purchase => purchase.paymentStatus === 'Paid').reduce((sum, purchase) => sum + purchase.amount, 0)
  const popularItems = menuItems.map(item => ({ ...item, sold: orders.reduce((sum, order) => sum + order.items.filter(line => line.id === item.id).reduce((n, line) => n + line.quantity, 0), 0) })).sort((a, b) => b.sold - a.sold).slice(0, 5)
  const dashboardOrders = dashboardRange === 'Today' ? todayOrders : dashboardRange === '7 days' ? orders.filter(o => Date.now() - new Date(o.createdAt).getTime() < 7 * 86400000) : orders
  const dashboardRevenue = dashboardOrders.reduce((sum, order) => sum + order.total, 0)
  const dashboardUnits = dashboardOrders.reduce((sum, order) => sum + order.items.reduce((n, line) => n + line.quantity, 0), 0)
  const dashboardItemSales = menuItems.map(item => ({ ...item, sold: dashboardOrders.reduce((sum, order) => sum + order.items.filter(line => line.id === item.id).reduce((n, line) => n + line.quantity, 0), 0), revenue: dashboardOrders.reduce((sum, order) => sum + order.items.filter(line => line.id === item.id).reduce((n, line) => n + line.price * line.quantity, 0), 0) })).filter(item => item.sold > 0).sort((a, b) => b.sold - a.sold)
  const dashboardCostedOrders = dashboardOrders.map(order => {
    let ingredientCost = 0
    let complete = true
    for (const line of order.items) {
      const recipe = recipes[line.id] ?? []
      if (!recipe.length) { complete = false; break }
      for (const ingredient of recipe) {
        const stockItem = stock.find(entry => entry.id === ingredient.stockItemId)
        if (!stockItem) { complete = false; break }
        ingredientCost += ingredient.quantity * line.quantity * stockItem.costPerUnit
      }
      if (!complete) break
    }
    return { order, ingredientCost, complete }
  }).filter(entry => entry.complete)
  const dashboardCostedRevenue = dashboardCostedOrders.reduce((sum, entry) => sum + entry.order.subtotal, 0)
  const dashboardIngredientCost = dashboardCostedOrders.reduce((sum, entry) => sum + entry.ingredientCost, 0)
  const dashboardGrossProfit = dashboardCostedRevenue - dashboardIngredientCost
  const dashboardDays = Array.from({ length: 7 }, (_, i) => { const day = new Date(); day.setDate(day.getDate() - (6 - i)); const key = day.toLocaleDateString('en-CA'); const amount = orders.filter(o => o.createdAt.slice(0, 10) === key).reduce((sum, o) => sum + o.total, 0); return { key, label: day.toLocaleDateString('en-IN', { weekday: 'short' }), amount } })
  const dashboardMaxDay = Math.max(1, ...dashboardDays.map(day => day.amount))

  const lowStockItems = stock.filter(item => item.quantity <= item.minimum)
  const stockValue = stock.reduce((sum, item) => sum + item.quantity * item.costPerUnit, 0)
  function addExpense() {
    const amount = Number(expenseAmount)
    if (!expenseDescription.trim() || !Number.isFinite(amount) || amount <= 0) { notify('Enter an expense description and a valid amount'); return }
    setExpenses(current => [{ id: 'EXP-' + Date.now(), date: todayKey(), category: expenseCategory, description: expenseDescription.trim(), amount, payment: expensePayment }, ...current])
    setExpenseDescription(''); setExpenseAmount('')
    notify('Expense saved')
  }
  function removeExpense(id: string) {
    setExpenses(current => current.filter(expense => expense.id !== id))
    notify('Expense removed')
  }
  function addSupplier() {
    if (!supplierName.trim()) { notify('Enter supplier name'); return }
    const phone = supplierPhone.replace(/\\D/g, '')
    if (supplierPhone.trim() && phone.length < 10) { notify('Enter a valid supplier phone number'); return }
    setSuppliers(current => [...current, { id: 'SUP-' + Date.now(), name: supplierName.trim(), phone, business: supplierBusiness.trim(), address: supplierAddress.trim() }])
    setSupplierName(''); setSupplierPhone(''); setSupplierBusiness(''); setSupplierAddress(''); notify('Supplier saved')
  }
  function addPurchase() {
    const amount = Number(purchaseAmount), supplier = suppliers.find(item => item.id === purchaseSupplierId)
    const stockItem = purchaseStockId ? stock.find(item => item.id === Number(purchaseStockId)) : undefined
    const quantity = purchaseQuantity === '' ? undefined : Number(purchaseQuantity)
    if (!supplier) { notify('Select a supplier'); return }
    if (!purchaseDate || !Number.isFinite(amount) || amount <= 0) { notify('Enter a valid purchase date and amount'); return }
    if (purchaseStockId && (!stockItem || quantity === undefined || !Number.isFinite(quantity) || quantity <= 0)) { notify('Enter a valid quantity for the selected stock item'); return }
    const record: Purchase = { id: 'PUR-' + Date.now(), date: purchaseDate, supplierId: supplier.id, supplierName: supplier.name, stockItemId: stockItem?.id, stockItemName: stockItem?.name, quantity, amount, payment: purchasePayment, paymentStatus: purchasePaymentStatus, notes: purchaseNotes.trim() }
    setPurchases(current => [record, ...current])
    if (stockItem && quantity !== undefined) setStock(current => current.map(item => item.id === stockItem.id ? { ...item, quantity: Number((item.quantity + quantity).toFixed(3)), costPerUnit: amount / quantity } : item))
    setPurchaseAmount(''); setPurchaseQuantity(''); setPurchaseStockId(''); setPurchaseNotes(''); setPurchaseDate(todayKey())
    notify(stockItem ? 'Purchase saved and inventory updated' : 'Purchase saved')
  }
  function markPurchasePaid(id: string) {
    setPurchases(current => current.map(purchase => purchase.id === id ? { ...purchase, paymentStatus: 'Paid' } : purchase))
    notify('Supplier payment marked as paid')
  }
  function addStockItem() {
    const quantity = Number(stockQuantity), minimum = Number(stockMinimum), cost = Number(stockCost)
    if (!stockName.trim() || !Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(minimum) || minimum < 0 || !Number.isFinite(cost) || cost < 0) { notify('Please enter valid stock details'); return }
    setStock(current => [...current, { id: Math.max(0, ...current.map(item => item.id)) + 1, name: stockName.trim(), unit: stockUnit, quantity, minimum, costPerUnit: cost }])
    setStockName(''); setStockQuantity(''); setStockMinimum(''); setStockCost(''); notify('Inventory item added')
  }
  function adjustStock(id: number, amount: number) {
    setStock(current => current.map(item => item.id === id ? { ...item, quantity: Math.max(0, Number((item.quantity + amount).toFixed(3))) } : item))
  }
  function addRecipeIngredient() {
    const quantity = Number(recipeQuantity)
    if (!recipeMenuId || !recipeStockId || !Number.isFinite(quantity) || quantity <= 0) { notify('Select a dish, ingredient and valid quantity'); return }
    setRecipes(current => ({ ...current, [recipeMenuId]: [...(current[recipeMenuId] ?? []).filter(line => line.stockItemId !== recipeStockId), { stockItemId: recipeStockId, quantity }] }))
    setRecipeQuantity('')
    notify('Recipe ingredient saved')
  }
  function removeRecipeIngredient(stockItemId: number) {
    setRecipes(current => ({ ...current, [recipeMenuId]: (current[recipeMenuId] ?? []).filter(line => line.stockItemId !== stockItemId) }))
  }
  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(''), 3500) }
  function addItem(item: MenuItem) {
    setCart(current => { const found = current.find(line => line.id === item.id); return found ? current.map(line => line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line) : [...current, { ...item, quantity: 1 }] })
  }
  function changeQuantity(id: number, amount: number) { setCart(current => current.map(line => line.id === id ? { ...line, quantity: line.quantity + amount } : line).filter(line => line.quantity > 0)) }
  function finishOrder() {
    if (!cart.length) return
    const required = new Map<number, number>()
    const unmappedItems: string[] = []
    for (const line of cart) {
      const recipe = recipes[line.id] ?? []
      if (!recipe.length) unmappedItems.push(line.name)
      for (const ingredient of recipe) required.set(ingredient.stockItemId, (required.get(ingredient.stockItemId) ?? 0) + ingredient.quantity * line.quantity)
    }
    const shortages = [...required.entries()].map(([stockId, amount]) => {
      const item = stock.find(entry => entry.id === stockId)
      return !item ? `An ingredient in the recipe is missing from inventory` : item.quantity + 0.000001 < amount ? `${item.name}: need ${Number(amount.toFixed(3))} ${item.unit}, available ${item.quantity} ${item.unit}` : ''
    }).filter(Boolean)
    if (shortages.length) { notify(`Not enough stock: ${shortages.join('; ')}`); return }
    const updatedStock = stock.map(item => required.has(item.id) ? { ...item, quantity: Math.max(0, Number((item.quantity - (required.get(item.id) ?? 0)).toFixed(3))) } : item)
    if (required.size) setStock(updatedStock)
    const customerPhone = checkoutCustomerPhone.replace(/\D/g, '').slice(-10)
    if (checkoutCustomerPhone.trim() && customerPhone.length !== 10) { notify('Enter a valid 10-digit mobile number or leave it blank'); return }
    if (redeemPoints > availableLoyaltyPoints) { notify('Not enough loyalty points available'); return }
    const earnedPoints = customerPhone ? Math.floor(subtotal / 100) : 0
    const discount = Math.min(subtotal + tax, redeemPoints)
    const order: Order = { id: `MRK-${Date.now().toString().slice(-6)}`, createdAt: new Date().toISOString(), customerName: checkoutCustomerName.trim() || undefined, customerPhone: customerPhone || undefined, loyaltyPointsEarned: earnedPoints, loyaltyPointsRedeemed: redeemPoints, loyaltyDiscount: discount, items: cart, subtotal, tax, total: subtotal + tax - discount, type: orderType, table: orderType === 'Dine in' ? table : 'Takeaway', payment, paymentStatus: 'Paid', paidAt: new Date().toISOString(), status: 'Preparing' }
    setOrders(current => [order, ...current])
    if (orderType === 'Dine in') setTables(current => current.map(t => t.id === table ? { ...t, status: 'Occupied' } : t))
    setCart([]); setShowCheckout(false); setCheckoutCustomerName(''); setCheckoutCustomerPhone(''); setCheckoutRedeemPoints('0'); setActiveNav('Orders'); setSelectedReceipt(order)
    notify(unmappedItems.length ? `Order created. Recipe not set for: ${unmappedItems.join(', ')}; those items did not deduct stock.` : `Order ${order.id} created and stock deducted`)
  }
  function markOrderPaid(id: string, method?: Order['payment']) {
    const paidAt = new Date().toISOString()
    setOrders(current => current.map(order => order.id === id ? { ...order, paymentStatus: 'Paid', paidAt, ...(method ? { payment: method } : {}) } : order))
    setSelectedReceipt(current => current?.id === id ? { ...current, paymentStatus: 'Paid', paidAt, ...(method ? { payment: method } : {}) } : current)
    notify(`Payment received for ${id}`)
  }
  function updateOrderStatus(id: string, status: Order['status']) {
    setOrders(current => {
      const target = current.find(order => order.id === id)
      const updated = current.map(order => order.id === id ? { ...order, status } : order)
      if (target?.type === 'Dine in') {
        const tableStillActive = updated.some(order =>
          order.type === 'Dine in' && order.table === target.table && order.status !== 'Completed'
        )
        setTables(currentTables => currentTables.map(row =>
          row.id === target.table ? { ...row, status: tableStillActive ? 'Occupied' : 'Available' } : row
        ))
      }
      return updated
    })
    notify(`Order marked ${status.toLowerCase()}`)
  }
  function exportReportCsv() {
    const headers = ['Order ID', 'Date & time', 'Order type', 'Table', 'Payment', 'Status', 'Items', 'Subtotal (INR)', 'Tax (INR)', 'Total (INR)']
    const cell = (value: string | number) => {
      let text = String(value)
      if (/^[=+@-]/.test(text)) text = "'" + text
      return '"' + text.replace(/"/g, '""') + '"'
    }
    const rows: (string | number)[][] = reportOrders.map(order => [
      order.id, new Date(order.createdAt).toLocaleString('en-IN'), order.type,
      order.table, order.payment, order.status,
      order.items.map(item => item.name + ' x' + item.quantity).join('; '),
      order.subtotal, order.tax, order.total,
    ])
    const csv = [headers, ...rows].map(row => row.map(value => cell(value)).join(',')).join('\r\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mrk-biryani-sales-' + reportRange.toLowerCase().replace(/\s+/g, '-') + '-' + todayKey() + '.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    notify('Exported ' + reportOrders.length + ' orders to CSV')
  }
  function openNewMenuItem(item?: MenuItem) {
    setEditing(item ?? null); setDraftName(item?.name ?? ''); setDraftCategory(item?.category ?? 'Biryani'); setDraftPrice(String(item?.price ?? 220)); setDraftTag(item?.tag ?? ''); setMenuModal(true)
  }
  function saveMenuItem() {
    const price = Number(draftPrice)
    if (!draftName.trim() || !Number.isFinite(price) || price <= 0) return
    if (editing) setMenuItems(current => current.map(item => item.id === editing.id ? { ...item, name: draftName.trim(), category: draftCategory, price, tag: draftTag.trim() || undefined } : item))
    else setMenuItems(current => [...current, { id: Math.max(0, ...current.map(item => item.id)) + 1, name: draftName.trim(), category: draftCategory, price, tag: draftTag.trim() || undefined, available: true }])
    setMenuModal(false); notify(editing ? 'Menu item updated' : 'Menu item added')
  }
  function deleteMenuItem(id: number) { if (window.confirm('Remove this item from the menu?')) setMenuItems(current => current.filter(item => item.id !== id)) }
  async function askFoodAssistant(raw: string) {
    const prompt = raw.trim()
    if (!prompt || aiLoading) return
    setAiInput('')
    setAiChat(current => [...current, { role: 'customer', text: prompt }])
    setAiLoading(true)
    await new Promise(resolve => window.setTimeout(resolve, 250))
    const available = menuItems.filter(item => item.available)
    const lower = prompt.toLowerCase()
    const budgetMatch = prompt.match(/(?:₹|rs\.?|rupees?\s*)(\d{2,5})/i) || prompt.match(/\b(\d{2,5})\s*(?:rupees?|rs)\b/i)
    const budget = budgetMatch ? Number(budgetMatch[1]) : undefined
    const wantsVeg = /\b(veg|vegetarian|paneer)\b/i.test(lower)
    const wantsNonVeg = /\b(non.?veg|chicken|mutton|meat)\b/i.test(lower)
    const wantsSweet = /\b(sweet|dessert|meetha|mithai)\b/i.test(lower)
    const wantsSpicy = /\b(spicy|spice|teekha|masaledar)\b/i.test(lower)
    const peopleMatch = prompt.match(/\b(\d+)\s*(?:people|person|log|persons)\b/i)
    const people = peopleMatch ? Number(peopleMatch[1]) : 1
    let candidates = available.filter(item => {
      if (wantsVeg && /chicken|mutton|meat|egg|fish/i.test(item.name)) return false
      if (wantsNonVeg && !/chicken|mutton|meat|egg|fish/i.test(item.name)) return false
      if (wantsSweet && item.category !== 'Desserts') return false
      if (budget && item.price > budget) return false
      return true
    })
    if (wantsSweet && !candidates.length) candidates = available.filter(item => item.category === 'Desserts')
    if (!candidates.length) candidates = available.filter(item => !budget || item.price <= budget)
    candidates.sort((a, b) => {
      const score = (item: MenuItem) => (wantsSpicy && /chicken|masala|biryani/i.test(item.name) ? 3 : 0) + (wantsSweet && item.category === 'Desserts' ? 5 : 0) + (item.tag === 'Popular' ? 2 : 0)
      return score(b) - score(a) || a.price - b.price
    })
    const picks = candidates.slice(0, 3)
    let reply = ''
    if (!picks.length) {
      reply = 'Sorry, abhi aapki preference ke hisaab se koi available dish nahi mili. Menu mein available items check karke dobara try karein.'
    } else {
      const intro = wantsSweet ? 'Aapke sweet craving ke liye' : wantsVeg ? 'Aapke veg preference ke hisaab se' : wantsNonVeg ? 'Aapke non-veg preference ke hisaab se' : wantsSpicy ? 'Aapke spicy mood ke liye' : 'Meri recommendation'
      reply = `${intro}: ${picks.map(item => `${item.name} (${money(item.price)})`).join(', ')}. `
      if (budget) reply += `Budget ₹${budget} ke andar options dikhaye hain. `
      if (people > 1) reply += `${people} logon ke liye quantity order karte waqt adjust kar sakte hain. `
      reply += 'Neeche Add button se dish POS cart mein daal sakte hain.'
    }
    setAiChat(current => [...current, { role: 'assistant', text: reply, picks }])
    setAiLoading(false)
  }
  function addAiPick(item: MenuItem) { addItem(item); notify(`${item.name} added to the POS cart`); setActiveNav('Point of sale') }
  const nav = [
    { label: 'Dashboard', icon: LayoutDashboard }, { label: 'Point of sale', icon: ShoppingCart }, { label: 'Orders', icon: ShoppingBag },
    { label: 'Tables', icon: Table2 }, { label: 'QR Menu', icon: QrCode }, { label: 'Kitchen display', icon: Soup }, { label: 'Menu management', icon: MenuIcon },
    { label: 'Customers', icon: Users }, { label: 'Inventory', icon: Package }, { label: 'Suppliers & purchases', icon: Wallet }, { label: 'AI food assistant', icon: Sparkles }, { label: 'Reports', icon: BarChart3 },
  ]
  const pageCopy: Record<string, string> = { Dashboard: 'Your restaurant at a glance. Track sales, orders and service in real time.', 'Point of sale': 'Build an order, choose a table and collect payment at the counter.', Orders: 'Track every order from preparation to completion.', Tables: 'Manage seating, occupancy and table availability.', 'QR Menu': 'Create printable QR codes so guests can browse the menu and order from their table.', 'Kitchen display': 'A live queue for the kitchen team.', 'Menu management': 'Manage dishes, categories, pricing and availability.', Customers: 'A quick view of guest activity from recorded orders.', Inventory: 'Track ingredients, stock levels and estimated stock value.', 'Suppliers & purchases': 'Manage suppliers, record ingredient purchases and track pending payments.', Reports: 'Review sales performance and popular menu items.' }

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar mobile-open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark">MRK</div><div><strong>MRK Biryani</strong><span>Restaurant workspace</span></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav className="nav-list">{nav.map(({ label, icon: Icon }) => <button className={activeNav === label ? 'nav-item active' : 'nav-item'} key={label} onClick={() => { setActiveNav(label); setMobileNav(false) }}><Icon size={18} strokeWidth={1.8}/><span>{label}</span>{label === 'Orders' && pendingOrders.length > 0 && <i className="nav-count">{pendingOrders.length}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => notify('Settings are coming in the next update')}><Settings size={18}/><span>Settings</span></button><button className="nav-item" onClick={() => notify('Contact your administrator for support')}><CircleHelp size={18}/><span>Help & support</span></button><div className="profile"><div className="avatar">A</div><div><strong>Admin workspace</strong><span>Local preview mode</span></div>{onSignOut && <button className="logout-button" onClick={onSignOut} aria-label="Sign out"><LogOut size={17}/></button>}</div></div>
    </aside>
    {qrOrderNotices.length > 0 && <div aria-live="polite" style={{ position: 'fixed', top: 82, right: 24, zIndex: 1000, width: 'min(370px, calc(100vw - 32px))', display: 'grid', gap: 10, maxHeight: 'calc(100vh - 110px)', overflowY: 'auto' }}>{qrOrderNotices.map(qrOrderNotice => <div role="status" key={qrOrderNotice.id} style={{ background: '#ffffff', border: '1px solid #dce8df', borderLeft: '4px solid #159957', borderRadius: 14, boxShadow: '0 14px 40px rgba(20,35,25,.18)', padding: 16, color: '#1d2b22' }}><div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}><div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: 10, background: '#eaf8ef', display: 'grid', placeItems: 'center', color: '#16834b' }}><Bell size={19}/></div><div style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 14 }}>New QR order · {qrOrderNotice.table}</b><span style={{ display: 'block', marginTop: 4, fontSize: 12, color: '#637168' }}>{qrOrderNotice.id} · {qrOrderNotice.items.reduce((n, item) => n + item.quantity, 0)} items · {money(qrOrderNotice.total)}</span><button onClick={() => { setActiveNav('Orders'); setQrOrderNotices(current => current.filter(order => order.id !== qrOrderNotice.id)) }} style={{ marginTop: 11, border: 0, borderRadius: 8, background: '#173d2a', color: '#fff', padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}>View order</button></div><button aria-label="Dismiss notification" onClick={() => setQrOrderNotices(current => current.filter(order => order.id !== qrOrderNotice.id))} style={{ border: 0, background: 'transparent', color: '#68756d', cursor: 'pointer', padding: 2 }}><X size={18}/></button></div></div>)}</div>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(v => !v)}><MenuIcon size={20}/></button><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{activeNav}</strong></div><div className="top-actions"><span className="open-pill"><i/> Store open</span><button className="icon-button" onClick={() => setActiveNav('Orders')} title="View orders"><Bell size={18}/>{pendingOrders.length > 0 && <em/>}</button><div className="top-date"><Clock3 size={16}/>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div></div></header>
      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</div><h1>{activeNav}</h1><p>{pageCopy[activeNav]}</p></div><button className="outline-button" onClick={() => { setOrders(readStore('mrk-orders', [])); notify('Workspace data refreshed') }}><RefreshCw size={15}/> Refresh</button></div>

        {activeNav === 'Dashboard' && <div className="dashboard-view">
          <div className="welcome-strip"><div><span className="welcome-kicker">WELCOME TO YOUR WORKSPACE</span><h2>Good service starts with a great overview.</h2><p>Here’s what’s happening at MRK Biryani today.</p></div><div className="welcome-art">🍛</div></div>
          <div className="stat-grid">
            <div className="stat-card"><div className="stat-top"><span>Today's revenue</span><span className="stat-icon orange"><IndianRupee size={17}/></span></div><strong>{money(todaySales)}</strong><small><TrendingUp size={13}/> From {todayOrders.length} orders today</small></div>
            <div className="stat-card"><div className="stat-top"><span>Orders today</span><span className="stat-icon purple"><ShoppingBag size={17}/></span></div><strong>{todayOrders.length}</strong><small><Activity size={13}/> {pendingOrders.length} currently active</small></div>
            <div className="stat-card"><div className="stat-top"><span>Items sold today</span><span className="stat-icon green"><Package size={17}/></span></div><strong>{todayItems}</strong><small>Across all recorded orders</small></div>
            <div className="stat-card"><div className="stat-top"><span>Available tables</span><span className="stat-icon blue"><Table2 size={17}/></span></div><strong>{tables.filter(t => t.status === 'Available').length}<small className="stat-total"> / {tables.length}</small></strong><small>{tables.filter(t => t.status === 'Occupied').length} tables occupied</small></div>
          </div>
          <div className="dashboard-columns"><section className="content-card"><div className="card-heading"><div><h2>Recent orders</h2><p>Your latest order activity</p></div><button className="text-action" onClick={() => setActiveNav('Orders')}>View all <span>→</span></button></div>{orders.length ? <div className="recent-list">{orders.slice(0, 5).map(order => <div className="recent-row" key={order.id}><div className="recent-order-icon"><ShoppingBag size={16}/></div><div className="recent-main"><strong>{order.id}</strong><span>{order.items.reduce((n, i) => n + i.quantity, 0)} items · {order.type === 'Dine in' ? order.table : 'Takeaway'}</span></div><div className="recent-end"><strong>{money(order.total)}</strong><Status status={order.status}/></div></div>)}</div> : <Empty icon={<ShoppingBag size={22}/>} title="No orders yet" text="Create your first order from Point of sale." action="Start an order" onClick={() => setActiveNav('Point of sale')}/>}</section>
          <section className="content-card"><div className="card-heading"><div><h2>Quick actions</h2><p>Common tasks, one click away</p></div></div><div className="quick-actions"><button onClick={() => setActiveNav('Point of sale')}><span className="quick-icon orange"><ShoppingCart size={18}/></span><span><b>New order</b><small>Start billing a guest</small></span><b>→</b></button><button onClick={() => openNewMenuItem()}><span className="quick-icon green"><Plus size={18}/></span><span><b>Add menu item</b><small>Create a new dish</small></span><b>→</b></button><button onClick={() => setActiveNav('Kitchen display')}><span className="quick-icon purple"><ChefHat size={18}/></span><span><b>Kitchen queue</b><small>Check pending dishes</small></span><b>→</b></button><button onClick={() => setActiveNav('Reports')}><span className="quick-icon blue"><BarChart3 size={18}/></span><span><b>View reports</b><small>Review sales activity</small></span><b>→</b></button></div></section></div>
          <section className="content-card popular-card"><div className="card-heading"><div><h2>Popular menu items</h2><p>Based on orders recorded in this workspace</p></div><button className="text-action" onClick={() => setActiveNav('Menu management')}>Manage menu →</button></div><div className="popular-grid">{popularItems.map((item, index) => <div className="popular-item" key={item.id}><span className="popular-rank">0{index + 1}</span><div><b>{item.name}</b><small>{item.category}</small></div><strong>{item.sold} sold</strong></div>)}</div></section>
          <section className="content-card smart-business-card">
            <div className="card-heading"><div><h2>Smart business insights</h2><p>Sales performance, menu trends and ingredient costing</p></div><select className="report-select" value={dashboardRange} onChange={e => setDashboardRange(e.target.value)}><option>Today</option><option>7 days</option><option>All time</option></select></div>
            <div className="smart-kpis">
              <div><span>Revenue · {dashboardRange}</span><b>{money(dashboardRevenue)}</b><small>{dashboardOrders.length} orders · {dashboardUnits} items sold</small></div>
              <div><span>Average order value</span><b>{money(dashboardOrders.length ? dashboardRevenue / dashboardOrders.length : 0)}</b><small>Average bill size</small></div>
              <div><span>Estimated gross profit</span><b>{money(dashboardGrossProfit)}</b><small>{dashboardCostedOrders.length} fully costed orders · before overheads</small></div>
            </div>
            <div className="smart-columns">
              <div className="smart-panel"><h3><TrendingUp size={15}/> Sales · last 7 days</h3><div className="smart-sales-chart">{dashboardDays.map(day => <div className="smart-day" key={day.key}><div className="smart-bar-track"><div className="smart-bar-fill" style={{height: day.amount ? `${Math.max(5, day.amount / dashboardMaxDay * 100)}%` : '3px'}} title={money(day.amount)}/></div><span>{day.label}</span><small>{day.amount ? money(day.amount) : '—'}</small></div>)}</div></div>
              <div className="smart-panel"><h3><Sparkles size={15}/> Menu performance</h3>{dashboardItemSales.length ? dashboardItemSales.slice(0,5).map((item,index) => <div className="smart-menu-row" key={item.id}><span className="smart-menu-rank">{index+1}</span><div><b>{item.name}</b><small>{item.sold} sold</small></div><strong>{money(item.revenue)}</strong></div>) : <p className="smart-empty">Sales insights will appear after your first orders.</p>}</div>
            </div>
            <div className="smart-bottom-grid">
              <div className="smart-alert-panel"><div className="smart-panel-heading"><h3><Package size={15}/> Inventory watch</h3><button className="text-action" onClick={() => setActiveNav('Inventory')}>Manage →</button></div>{lowStockItems.length ? lowStockItems.slice(0,5).map(item => <div className="smart-stock-row" key={item.id}><span><b>{item.name}</b><small>{item.quantity} {item.unit} left · minimum {item.minimum}</small></span><em>Low stock</em></div>) : <p className="smart-empty">No low-stock alerts. Add stock levels to enable monitoring.</p>}</div>
              <div className="smart-profit-panel"><h3><IndianRupee size={15}/> Cost & profit snapshot</h3><div><span>Ingredient cost (costed orders)</span><b>{money(dashboardIngredientCost)}</b></div><div><span>Revenue from costed orders</span><b>{money(dashboardCostedRevenue)}</b></div><div className="smart-profit-total"><span>Estimated gross profit</span><strong>{money(dashboardGrossProfit)}</strong></div><p>Estimate uses current recipe quantities and ingredient costs. Only orders with complete recipe mappings are included; rent, salaries and other overheads are not included.</p></div>
            </div>
          </section>
        </div>}

        {activeNav === 'AI food assistant' && <div className="ai-assistant-layout"><section className="ai-hero"><div className="ai-orb"><Sparkles size={30}/></div><div><span className="ai-kicker">MRK SMART DINING</span><h2>Meet your personal food guide.</h2><p>Ask in your own words. Find dishes by taste, budget, mood or dietary preference.</p></div><div className="ai-hero-food">🍛</div></section><div className="ai-chat-card"><div className="ai-chat-head"><div className="ai-avatar"><Sparkles size={18}/></div><div><b>MRK Food Assistant</b><span><i/> Ready to recommend</span></div><span className="ai-demo-tag">FREE MENU GUIDE</span></div><div className="ai-messages">{aiChat.map((msg, index) => <div className={msg.role === 'customer' ? 'ai-message customer' : 'ai-message assistant'} key={index}><div className="ai-bubble">{msg.text}</div>{msg.picks && msg.picks.length > 0 && <div className="ai-picks">{msg.picks.map(item => <article className="ai-pick" key={item.id}><div className="ai-pick-emoji">{item.category === 'Biryani' ? '🍛' : item.category === 'Starters' ? '🍗' : item.category === 'Desserts' ? '🍮' : '🥤'}</div><div><b>{item.name}</b><span>{item.category} · {money(item.price)}</span></div><button onClick={() => addAiPick(item)}><Plus size={14}/> Add</button></article>)}</div>}</div>)}</div><div className="ai-suggestions"><span>Try asking:</span>{['Spicy chicken under ₹250','Veg option under ₹200','Something sweet','Best family meal'].map(s => <button key={s} onClick={() => askFoodAssistant(s)}>{s}</button>)}</div><form className="ai-composer" onSubmit={e => { e.preventDefault(); askFoodAssistant(aiInput) }}><input value={aiInput} onChange={e => setAiInput(e.target.value)} placeholder="Tell me what you feel like eating..." aria-label="Ask the food assistant"/><button type="submit" disabled={!aiInput.trim() || aiLoading}>{aiLoading ? "Thinking…" : <><Send size={17}/> Send</>}</button></form><p className="ai-disclaimer">Free menu-based suggestions use your currently available dishes and prices. No paid AI API is used.</p></div><aside className="ai-side-card"><span className="ai-side-icon"><Heart size={18}/></span><h3>Great recommendations start with you.</h3><p>The assistant can narrow down dishes using:</p><ul><li>Budget and price range</li><li>Veg or non-veg preference</li><li>Spice cravings and food mood</li><li>Available dishes and current prices</li></ul><button onClick={() => { setAiChat([{ role: 'assistant', text: 'Namaste! 👋 I’m your MRK food guide. Tell me your budget, spice preference, veg/non-veg choice or mood — I’ll suggest something delicious from our menu.' }]) }}>Start a fresh chat</button></aside></div>}

        {activeNav === 'Point of sale' && <div className="pos-layout"><section className="menu-panel"><div className="section-top"><div><h2>Menu</h2><p>Select items to add them to the current order.</p></div><span className="menu-availability"><i/> Menu available</span></div><div className="search-wrap"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search dishes..."/></div><div className="category-tabs">{categories.map(item => <button key={item} className={category === item ? 'category-tab selected' : 'category-tab'} onClick={() => setCategory(item)}>{item}</button>)}</div><div className="menu-grid">{filtered.map(item => <button className="menu-card" key={item.id} onClick={() => addItem(item)}><div className={`food-art food-photo food-photo-${item.id}`} aria-label={`${item.name} food photo`}>{item.tag && <small>{item.tag}</small>}</div><div className="food-info"><strong>{item.name}</strong><div><b>{money(item.price)}</b><span><Plus size={15}/></span></div></div></button>)}</div>{!filtered.length && <div className="empty-search">No dishes found. Try another search.</div>}</section>
          <section className="order-panel"><div className="order-heading"><div><h2>Current order</h2><p>{cart.length ? `${cart.reduce((n, i) => n + i.quantity, 0)} items selected` : 'New order'}</p></div><button className="clear-button" onClick={() => setCart([])} disabled={!cart.length}><Trash2 size={15}/> Clear</button></div><div className="order-options"><div className="segmented">{(['Dine in', 'Takeaway'] as const).map(type => <button key={type} className={orderType === type ? 'chosen' : ''} onClick={() => setOrderType(type)}>{type}</button>)}</div>{orderType === 'Dine in' && <label className="table-select">Table <select value={table} onChange={e => setTable(e.target.value)}>{tables.filter(t => t.status !== 'Occupied' || t.id === table).map(t => <option key={t.id}>{t.id}</option>)}</select><ChevronDown size={14}/></label>}</div><div className="cart-content">{cart.length === 0 ? <div className="empty-cart"><div><ShoppingBag size={25}/></div><strong>Your order is empty</strong><span>Choose a dish from the menu to get started.</span></div> : cart.map(item => <div className="cart-line" key={item.id}><div className="cart-food-icon">🍛</div><div className="cart-line-info"><strong>{item.name}</strong><span>{money(item.price)} each</span><div className="quantity"><button onClick={() => changeQuantity(item.id, -1)}><Minus size={13}/></button><b>{item.quantity}</b><button onClick={() => changeQuantity(item.id, 1)}><Plus size={13}/></button></div></div><strong className="line-total">{money(item.price * item.quantity)}</strong></div>)}</div><div className="bill-summary"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Estimated GST (5%)</span><b>{money(tax)}</b></div><div className="total-row"><strong>Total</strong><strong>{money(total)}</strong></div></div><div className="payment-method"><span>Payment method</span><div>{(['Cash', 'UPI', 'Card'] as const).map(method => <button key={method} className={payment === method ? 'payment-selected' : ''} onClick={() => setPayment(method)}>{method === 'Cash' ? <Wallet size={15}/> : <CreditCard size={15}/>}{method}</button>)}</div></div><button className="checkout-button" disabled={!cart.length} onClick={() => setShowCheckout(true)}>Review order <span>{money(total)}</span></button><p className="secure-note">Record keeping only · No payment is processed</p></section></div>}

        {activeNav === 'Orders' && <section className="content-card"><div className="card-heading"><div><h2>Order management</h2><p>{orders.length} orders · {money(orders.filter(order => order.paymentStatus !== 'Paid').reduce((sum, order) => sum + order.total, 0))} payment pending</p></div><button className="primary-button" onClick={() => setActiveNav('Point of sale')}><Plus size={14}/> New order</button></div><div className="filter-row orders-filter-row"><div className="filter-tabs">{['All', 'Preparing', 'Ready', 'Completed'].map(f => <button key={f} className={orderFilter === f ? 'active' : ''} onClick={() => setOrderFilter(f)}>{f}</button>)}</div><label className="order-search"><Search size={14}/><input value={orderSearch} onChange={e => setOrderSearch(e.target.value)} placeholder="Search order, table, customer or item..." />{orderSearch && <button onClick={() => setOrderSearch('')} aria-label="Clear search"><X size={13}/></button>}</label><span className="muted-caption">{visibleOrders.length} results · Newest first</span>{tableOrdersFilter && <button className="text-action" onClick={() => setTableOrdersFilter('')}>Clear table filter ×</button>}</div>{visibleOrders.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Order</th><th>Time</th><th>Type / table</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Update</th><th>Receipt</th></tr></thead><tbody>{visibleOrders.map(order => <tr key={order.id}><td><b>{order.id}</b></td><td>{new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td><td>{order.type === 'Dine in' ? order.table : 'Takeaway'}</td><td>{order.items.reduce((n, i) => n + i.quantity, 0)}</td><td><b>{money(order.total)}</b></td><td><div className="payment-cell"><span className={order.paymentStatus === 'Paid' ? 'payment-state paid' : 'payment-state unpaid'}>{order.paymentStatus === 'Paid' ? 'Paid' : 'Unpaid'}</span>{order.paymentStatus !== 'Paid' && <button className="collect-payment-button" onClick={() => markOrderPaid(order.id)}>Receive payment</button>}</div></td><td><Status status={order.status}/></td><td><select className="status-select" value={order.status} onChange={e => updateOrderStatus(order.id, e.target.value as Order['status'])}><option>Preparing</option><option>Ready</option><option>Completed</option></select></td><td><button className="receipt-action" onClick={() => setSelectedReceipt(order)}><span>↗</span> View / print</button></td></tr>)}</tbody></table></div> : <Empty icon={<ShoppingBag size={22}/>} title="No matching orders" text="New orders will appear here once created." action="Create order" onClick={() => setActiveNav('Point of sale')}/>}</section>}

        {activeNav === 'Kitchen display' && <div className="kitchen-view"><div className="kitchen-summary"><div><ChefHat size={20}/><b>{pendingOrders.length} active tickets</b></div><div className="kitchen-summary-stats"><span><i className="kitchen-dot preparing-dot"/> {pendingOrders.filter(o => o.status === 'Preparing').length} preparing</span><span><i className="kitchen-dot ready-dot"/> {pendingOrders.filter(o => o.status === 'Ready').length} ready</span><span>Oldest first · Live workspace</span></div></div>{pendingOrders.length ? <div className="kitchen-grid">{[...pendingOrders].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).map(order => { const waitingMinutes = Math.max(0, Math.floor((kitchenNow - new Date(order.createdAt).getTime()) / 60000)); return <article className={`kitchen-ticket ${order.status.toLowerCase()}-ticket`} key={order.id}><div className="ticket-head"><div><span className="ticket-label">ORDER TICKET</span><h3>{order.id}</h3></div><Status status={order.status}/></div><div className="ticket-meta"><span><Clock3 size={13}/>{new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span><b>{order.type === 'Dine in' ? order.table : 'Takeaway'}</b></div><div className={waitingMinutes >= 15 && order.status === 'Preparing' ? 'ticket-wait overdue' : 'ticket-wait'}><Clock3 size={13}/>{waitingMinutes < 1 ? 'Just received' : `Waiting ${waitingMinutes} min`}{waitingMinutes >= 15 && order.status === 'Preparing' ? ' · Check this order' : ''}</div><div className="ticket-items">{order.items.map(item => <div key={item.id}><b>{item.quantity} ×</b><span>{item.name}</span></div>)}</div><div className="ticket-actions">{order.status === 'Preparing' ? <button className="primary-button" onClick={() => updateOrderStatus(order.id, 'Ready')}><CircleCheck size={14}/> Mark ready</button> : <button className="primary-button ready-action" onClick={() => updateOrderStatus(order.id, 'Completed')}><Check size={14}/> Complete order</button>}</div></article> })}</div> : <Empty icon={<ChefHat size={22}/>} title="Kitchen is all caught up" text="New orders will appear here when they are placed." action="Go to POS" onClick={() => setActiveNav('Point of sale')}/>}</div>}

        {activeNav === 'QR Menu' && <section className="content-card qr-admin"><div className="card-heading"><div><h2>Table QR ordering</h2><p>Guests scan the code, choose dishes and send orders directly to your Orders and Kitchen screens.</p></div><button className="primary-button" onClick={() => window.print()}><QrCode size={15}/> Print QR codes</button></div><div className="qr-admin-note"><b>How it works</b><span>Print each table's QR and place it on the table. Customers order without installing an app. Orders are marked as pay-at-counter and appear in the kitchen.</span></div><div className="qr-admin-grid">{tables.map(t => { const url = `${window.location.origin}/menu?table=${encodeURIComponent(t.id)}`; const image = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(url)}`; return <article className="qr-admin-card" key={t.id}><div className="qr-admin-code"><img src={image} alt={`QR code for ${t.id}`}/></div><h3>{t.id}</h3><p>{t.seats} seats · {t.status}</p><a href={url} target="_blank" rel="noreferrer">Preview customer menu ↗</a></article> })}</div><p className="qr-admin-footnote">Keep each QR code assigned to its matching table. Menu changes and item availability are read from your POS workspace.</p></section>}
         {activeNav === 'Tables' && <div className="tables-view"><div className="table-stats"><div><span className="table-dot available"/>Available <b>{tables.filter(t => t.status === 'Available').length}</b></div><div><span className="table-dot occupied"/>Occupied <b>{tables.filter(t => t.status === 'Occupied').length}</b></div><div><span className="table-dot reserved"/>Reserved <b>{tables.filter(t => t.status === 'Reserved').length}</b></div></div><div className="table-card-grid">{tables.map(t => { const tableOrders = orders.filter(order => order.type === 'Dine in' && order.table === t.id); const activeTableOrders = tableOrders.filter(order => order.status !== 'Completed'); const activeValue = activeTableOrders.reduce((sum, order) => sum + order.total, 0); const latestTableOrder = tableOrders[0]; return <article className={`dining-table ${t.status.toLowerCase()}`} key={t.id}><div className="table-card-top"><Table2 size={19}/><span>{t.status}</span></div><h3>{t.id}</h3><p><Users size={13}/> {t.seats} seats</p><div className="table-order-summary"><div><span>Active orders</span><b>{activeTableOrders.length}</b></div><div><span>Active value</span><b>{money(activeValue)}</b></div>{latestTableOrder && <small>Latest: {latestTableOrder.id} · {new Date(latestTableOrder.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</small>}</div>{tableOrders.length > 0 && <button className="table-history-button" onClick={() => { setTableOrdersFilter(t.id); setOrderFilter('All'); setActiveNav('Orders') }}>View order history ({tableOrders.length}) →</button>}<select value={t.status} onChange={e => setTables(current => current.map(row => row.id === t.id ? { ...row, status: e.target.value as DiningTable['status'] } : row))}><option>Available</option><option>Occupied</option><option>Reserved</option></select></article> })}</div></div>}

        {activeNav === 'Menu management' && <section className="content-card"><div className="card-heading"><div><h2>Menu catalogue</h2><p>{menuItems.length} items · Manage names, categories and prices</p></div><button className="primary-button" onClick={() => openNewMenuItem()}><Plus size={14}/> Add item</button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Item name</th><th>Category</th><th>Price</th><th>Tag</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{menuItems.map(item => <tr key={item.id}><td><div className="menu-name-cell"><span>{item.category === 'Biryani' ? '🍛' : item.category === 'Starters' ? '🍗' : '🍽️'}</span><b>{item.name}</b></div></td><td>{item.category}</td><td><b>{money(item.price)}</b></td><td>{item.tag || '—'}</td><td><button className={item.available ? 'availability-toggle on' : 'availability-toggle'} onClick={() => setMenuItems(current => current.map(row => row.id === item.id ? { ...row, available: !row.available } : row))}>{item.available ? 'Available' : 'Hidden'}</button></td><td><div className="row-actions"><button onClick={() => openNewMenuItem(item)} title="Edit"><Pencil size={15}/></button><button onClick={() => deleteMenuItem(item.id)} title="Delete"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div></section>}


        {activeNav === 'Inventory' && <div className="inventory-view">
          <div className="inventory-kpis">
            <div className="stat-card"><div className="stat-top"><span>Stock items</span><Package size={17}/></div><strong>{stock.length}</strong><small>Ingredients and supplies tracked</small></div>
            <div className="stat-card"><div className="stat-top"><span>Low stock alerts</span><CircleAlert size={17}/></div><strong>{lowStockItems.length}</strong><small>At or below minimum level</small></div>
            <div className="stat-card"><div className="stat-top"><span>Estimated stock value</span><IndianRupee size={17}/></div><strong>{money(stockValue)}</strong><small>Based on cost per unit entered</small></div>
          </div>
          <section className="content-card inventory-add">
            <div className="card-heading"><div><h2>Add inventory item</h2><p>Enter your actual ingredient quantity and minimum stock alert.</p></div></div>
            <div className="inventory-form">
              <label className="editor-label">Ingredient / item<input value={stockName} onChange={e => setStockName(e.target.value)} placeholder="e.g. Basmati rice"/></label>
              <label className="editor-label">Unit<select value={stockUnit} onChange={e => setStockUnit(e.target.value)}>{['kg','g','litre','ml','piece','packet','dozen'].map(unit => <option key={unit}>{unit}</option>)}</select></label>
              <label className="editor-label">Current quantity<input type="number" min="0" step="0.001" value={stockQuantity} onChange={e => setStockQuantity(e.target.value)} placeholder="e.g. 25"/></label>
              <label className="editor-label">Low stock at<input type="number" min="0" step="0.001" value={stockMinimum} onChange={e => setStockMinimum(e.target.value)} placeholder="e.g. 5"/></label>
              <label className="editor-label">Cost per unit (₹)<input type="number" min="0" step="0.01" value={stockCost} onChange={e => setStockCost(e.target.value)} placeholder="e.g. 90"/></label>
              <button className="primary-button inventory-add-button" disabled={!stockName.trim() || stockQuantity === '' || stockMinimum === '' || stockCost === ''} onClick={addStockItem}><Plus size={14}/> Add item</button>
            </div>
          </section>
          <section className="content-card inventory-list-card">
            <div className="card-heading"><div><h2>Stock register</h2><p>{stock.length} items · Update quantities when stock comes in or is used.</p></div>{lowStockItems.length > 0 && <span className="inventory-alert">{lowStockItems.length} need attention</span>}</div>
            {stock.length ? <div className="table-scroll"><table className="data-table inventory-table"><thead><tr><th>Item</th><th>Available</th><th>Minimum</th><th>Cost / unit</th><th>Stock value</th><th>Stock action</th></tr></thead><tbody>{stock.map(item => <tr key={item.id}><td><b>{item.name}</b><small className="inventory-unit">{item.unit}</small></td><td><b>{item.quantity} {item.unit}</b>{item.quantity <= item.minimum && <span className="inventory-low">Low stock</span>}</td><td>{item.minimum} {item.unit}</td><td>{money(item.costPerUnit)}</td><td><b>{money(item.quantity * item.costPerUnit)}</b></td><td><div className="inventory-actions"><button onClick={() => adjustStock(item.id, -1)} disabled={item.quantity <= 0} aria-label={`Use one ${item.unit} of ${item.name}`}>−</button><button onClick={() => adjustStock(item.id, 1)} aria-label={`Add one ${item.unit} of ${item.name}`}>+</button><button className="inventory-delete" onClick={() => { if (window.confirm(`Delete ${item.name} from inventory?`)) setStock(current => current.filter(row => row.id !== item.id)) }} aria-label={`Delete ${item.name}`}><Trash2 size={13}/></button></div></td></tr>)}</tbody></table></div> : <Empty icon={<Package size={22}/>} title="No inventory added yet" text="Add your first ingredient above. Use your real quantities; no sample stock is pre-filled." action="Add first item" onClick={() => document.querySelector<HTMLInputElement>('.inventory-add input')?.focus()}/>}
          </section>
          <section className="content-card recipe-builder">
            <div className="card-heading"><div><h2>Recipe mapping · Automatic stock deduction</h2><p>Har dish ke liye ek serving mein lagne wali ingredient quantity set karein. Quantity inventory wali same unit mein honi chahiye.</p></div></div>
            {stock.length && menuItems.length ? <>
              <div className="recipe-form">
                <label className="editor-label">Menu dish<select value={recipeMenuId} onChange={e => setRecipeMenuId(Number(e.target.value))}>{menuItems.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label className="editor-label">Ingredient<select value={recipeStockId} onChange={e => setRecipeStockId(Number(e.target.value))}><option value={0}>Select ingredient</option>{stock.map(item => <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>)}</select></label>
                <label className="editor-label">Quantity per serving<input type="number" min="0.001" step="0.001" value={recipeQuantity} onChange={e => setRecipeQuantity(e.target.value)} placeholder="e.g. 0.15"/></label>
                <button className="primary-button recipe-add-button" disabled={!recipeStockId || !recipeQuantity || Number(recipeQuantity) <= 0} onClick={addRecipeIngredient}><Plus size={14}/> Add ingredient</button>
              </div>
              <div className="recipe-current"><strong>Recipe for {menuItems.find(item => item.id === recipeMenuId)?.name ?? 'selected dish'}</strong>
                {(recipes[recipeMenuId] ?? []).length ? (recipes[recipeMenuId] ?? []).map(line => { const ingredient = stock.find(item => item.id === line.stockItemId); return <div className="recipe-line" key={line.stockItemId}><span>{ingredient?.name ?? 'Missing inventory item'}</span><b>{line.quantity} {ingredient?.unit ?? ''} / serving</b><button onClick={() => removeRecipeIngredient(line.stockItemId)} aria-label="Remove recipe ingredient"><Trash2 size={13}/></button></div> }) : <p className="recipe-empty">No ingredients mapped yet. Add the ingredients used in one serving of this dish.</p>}
              </div>
            </> : <p className="recipe-empty">Pehle Inventory mein ingredients aur Menu Management mein dishes add karein. Phir yahan recipe mapping set karein.</p>}
          </section>
          <p className="inventory-note"><CircleAlert size={14}/> Automatic deduction sirf un dishes par chalega jinki recipe yahan configure ki gayi hai. Recipe quantity inventory ke same unit mein daalein (jaise rice 0.15 kg per serving). Stock kam hua toh order confirm nahi hoga. Jin dishes ki recipe nahi bani, unka stock deduct nahi hoga.</p>
        </div>}

        {activeNav === 'Suppliers & purchases' && <div className="supplier-page">
          <div className="inventory-kpis supplier-kpis">
            <div className="stat-card"><div className="stat-top"><span>Suppliers</span><Users size={17}/></div><strong>{suppliers.length}</strong><small>Saved supplier contacts</small></div>
            <div className="stat-card"><div className="stat-top"><span>Total purchases</span><Package size={17}/></div><strong>{money(purchaseTotal)}</strong><small>{purchases.length} purchase records</small></div>
            <div className="stat-card"><div className="stat-top"><span>Pending payments</span><Wallet size={17}/></div><strong>{money(pendingSupplierPayments)}</strong><small>Paid purchases: {money(paidPurchases)}</small></div>
          </div>
          <section className="content-card"><div className="card-heading"><div><h2>Add supplier</h2><p>Save your regular ingredient and packaging vendors.</p></div></div>
            <div className="supplier-form">
              <label className="editor-label">Supplier name<input value={supplierName} onChange={e => setSupplierName(e.target.value)} placeholder="e.g. Rahul Traders"/></label>
              <label className="editor-label">Phone<input value={supplierPhone} onChange={e => setSupplierPhone(e.target.value.replace(/[^0-9+ -]/g, '').slice(0,16))} placeholder="Mobile number" inputMode="tel"/></label>
              <label className="editor-label">Business / company<input value={supplierBusiness} onChange={e => setSupplierBusiness(e.target.value)} placeholder="Company name (optional)"/></label>
              <label className="editor-label">Address<input value={supplierAddress} onChange={e => setSupplierAddress(e.target.value)} placeholder="Area / address (optional)"/></label>
              <button className="primary-button" disabled={!supplierName.trim()} onClick={addSupplier}><Plus size={14}/> Save supplier</button>
            </div>
            <div className="supplier-directory">{suppliers.length ? suppliers.map(supplier => <div className="supplier-row" key={supplier.id}><div><b>{supplier.name}</b><small>{[supplier.business, supplier.phone, supplier.address].filter(Boolean).join(' · ') || 'No extra details'}</small></div><span>{purchases.filter(purchase => purchase.supplierId === supplier.id).length} purchases</span></div>) : <p className="expense-empty">No suppliers yet. Add your first supplier above.</p>}</div>
          </section>
          <section className="content-card"><div className="card-heading"><div><h2>Record a purchase</h2><p>Link an inventory item to automatically add the received quantity to stock.</p></div></div>
            <div className="purchase-form">
              <label className="editor-label">Supplier<select value={purchaseSupplierId} onChange={e => setPurchaseSupplierId(e.target.value)}><option value="">Select supplier</option>{suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
              <label className="editor-label">Purchase date<input type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)}/></label>
              <label className="editor-label">Inventory item (optional)<select value={purchaseStockId} onChange={e => { setPurchaseStockId(e.target.value); setPurchaseQuantity('') }}><option value="">No stock link</option>{stock.map(item => <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>)}</select></label>
              {purchaseStockId && <label className="editor-label">Quantity received ({stock.find(item => item.id === Number(purchaseStockId))?.unit ?? 'unit'})<input type="number" min="0.001" step="0.001" value={purchaseQuantity} onChange={e => setPurchaseQuantity(e.target.value)} placeholder="e.g. 10"/></label>}
              <label className="editor-label">Total amount (₹)<input type="number" min="0.01" step="0.01" value={purchaseAmount} onChange={e => setPurchaseAmount(e.target.value)} placeholder="0"/></label>
              <label className="editor-label">Payment method<select value={purchasePayment} onChange={e => setPurchasePayment(e.target.value as Purchase['payment'])}><option>Cash</option><option>UPI</option><option>Card</option></select></label>
              <label className="editor-label">Payment status<select value={purchasePaymentStatus} onChange={e => setPurchasePaymentStatus(e.target.value as Purchase['paymentStatus'])}><option>Paid</option><option>Pending</option></select></label>
              <label className="editor-label purchase-notes-field">Notes (optional)<input value={purchaseNotes} onChange={e => setPurchaseNotes(e.target.value)} placeholder="Invoice number or purchase details"/></label>
              <button className="primary-button" disabled={!purchaseSupplierId || !purchaseAmount || Number(purchaseAmount) <= 0 || (!!purchaseStockId && (!purchaseQuantity || Number(purchaseQuantity) <= 0))} onClick={addPurchase}><Plus size={14}/> Save purchase</button>
            </div>
            <p className="expense-disclaimer">When an inventory item and quantity are selected, received stock is added immediately. The item's cost per unit is updated using this purchase amount divided by quantity. Saving a purchase without a stock item records only the purchase.</p>
          </section>
          <section className="content-card"><div className="card-heading"><div><h2>Purchase history</h2><p>{purchases.length} records · Newest first</p></div></div>
            {purchases.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Date / ID</th><th>Supplier</th><th>Stock received</th><th>Amount</th><th>Payment</th><th>Action</th></tr></thead><tbody>{purchases.map(purchase => <tr key={purchase.id}><td><b>{purchase.date}</b><small>{purchase.id}</small></td><td><b>{purchase.supplierName}</b>{purchase.notes && <small>{purchase.notes}</small>}</td><td>{purchase.stockItemName ? <>{purchase.stockItemName}<small>{purchase.quantity} units</small></> : 'Not linked'}</td><td><b>{money(purchase.amount)}</b></td><td><span className={purchase.paymentStatus === 'Paid' ? 'payment-state paid' : 'payment-state unpaid'}>{purchase.paymentStatus}</span><small>{purchase.payment}</small></td><td>{purchase.paymentStatus === 'Pending' ? <button className="collect-payment-button" onClick={() => markPurchasePaid(purchase.id)}>Mark paid</button> : <span className="expense-disclaimer">Settled</span>}</td></tr>)}</tbody></table></div> : <p className="expense-empty">No purchases recorded yet. Add a supplier, then record your first purchase.</p>}
          </section>
        </div>}

         {activeNav === 'Customers' && <div className="customer-crm"><section className="content-card"><div className="card-heading"><div><h2>Customer loyalty</h2><p>Customer history is grouped by mobile number collected at checkout.</p></div><span className="coming-chip">CUSTOMER CRM</span></div><div className="customer-summary"><div><span>Known customers</span><b>{customerProfiles.length}</b></div><div><span>Repeat customers</span><b>{customerProfiles.filter(c => c.visits > 1).length}</b></div><div><span>Customer-linked sales</span><b>{money(customerProfiles.reduce((sum,c) => sum + c.spend, 0))}</b></div><div><span>Points in circulation</span><b>{customerProfiles.reduce((sum,c) => sum + c.pointsBalance, 0).toLocaleString('en-IN')}</b></div></div><p className="customer-privacy-note"><CircleAlert size={14}/> Customer details are optional. Ask permission before recording a guest’s phone number. Existing orders remain unchanged.</p></section><section className="content-card"><div className="card-heading"><div><h2>Customer directory</h2><p>{customerProfiles.length} profiles · Sorted by lifetime spend</p></div></div>{customerProfiles.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Customer</th><th>Mobile</th><th>Visits</th><th>Lifetime spend</th><th>Points balance</th><th>Last visit</th><th>Loyalty</th></tr></thead><tbody>{customerProfiles.map(customer => <tr key={customer.phone}><td><b>{customer.name}</b></td><td>{customer.phone}</td><td><b>{customer.visits}</b></td><td><b>{money(customer.spend)}</b></td><td><b>{customer.pointsBalance}</b> pts</td><td>{new Date(customer.lastVisit).toLocaleDateString('en-IN')}</td><td><span className={customer.visits > 1 ? 'customer-repeat' : 'customer-new'}>{customer.visits > 1 ? 'Repeat guest' : 'New guest'}</span></td></tr>)}</tbody></table></div> : <Empty icon={<Users size={22}/>} title="No customer profiles yet" text="Add a guest name and mobile number when confirming a POS order. Their visit history will appear here." action="Create an order" onClick={() => setActiveNav('Point of sale')}/>}</section></div>}

        {activeNav === 'Reports' && <div className="reports-view"><section className="content-card"><div className="card-heading"><div><h2>Sales overview</h2><p>Revenue from orders recorded in this workspace</p></div><div className="report-actions"><select className="report-select" value={reportRange} onChange={e => setReportRange(e.target.value)}><option>Today</option><option>7 days</option><option>All time</option></select><button className="outline-button" onClick={exportReportCsv}>Export CSV</button></div></div><div className="report-kpis"><div><span>Total revenue</span><b>{money(reportSales)}</b></div><div><span>Orders</span><b>{reportOrders.length}</b></div><div><span>Average ticket</span><b>{money(reportOrders.length ? reportSales / reportOrders.length : 0)}</b></div></div><div className="report-bars">{Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const key = d.toLocaleDateString('en-CA'); const amount = orders.filter(o => o.createdAt.slice(0, 10) === key).reduce((s, o) => s + o.total, 0); const max = Math.max(1, ...Array.from({ length: 7 }, (_, j) => { const x = new Date(); x.setDate(x.getDate() - (6 - j)); return orders.filter(o => o.createdAt.slice(0, 10) === x.toLocaleDateString('en-CA')).reduce((s, o) => s + o.total, 0) })); return <div className="bar-column" key={key}><div className="bar-track"><div className="bar-fill" style={{ height: `${Math.max(4, amount / max * 100)}%` }} title={money(amount)}/></div><span>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</span></div> })}</div></section><section className="content-card collection-card"><div className="card-heading"><div><h2>Payment collection</h2><p>Confirmed payments only · {paidReportOrders.length} paid orders</p></div><span className="collection-period">{reportRange}</span></div><div className="collection-total"><span>Total collected</span><strong>{money(collectedTotal)}</strong></div><div className="collection-methods">{paymentBreakdown.map(entry => <div className="collection-method" key={entry.method}><div><span>{entry.method}</span><b>{money(entry.amount)}</b></div><small>{entry.count} paid {entry.count === 1 ? 'order' : 'orders'}</small><div className="collection-track"><i style={{ width: (collectedTotal ? entry.amount / collectedTotal * 100 : 0) + '%' }}/></div></div>)}</div><div className="collection-pending"><span>Payment pending</span><b>{money(pendingCollection)}</b></div></section><section className="content-card expense-card"><div className="card-heading"><div><h2>Expense management</h2><p>Record daily operating expenses · {reportExpenses.length} entries</p></div><span className="collection-period">{reportRange}</span></div><div className="expense-kpis"><div><span>Recorded expenses</span><b>{money(expenseTotal)}</b></div><div><span>Collected − expenses</span><b className={cashAfterExpenses < 0 ? 'expense-negative' : ''}>{money(cashAfterExpenses)}</b></div></div><div className="expense-form"><label>Category<select value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}><option>Ingredients</option><option>Staff salary</option><option>Rent</option><option>Electricity</option><option>Gas</option><option>Packaging</option><option>Delivery</option><option>Maintenance</option><option>Marketing</option><option>Other</option></select></label><label>Description<input value={expenseDescription} onChange={e => setExpenseDescription(e.target.value)} placeholder="e.g. Vegetable purchase"/></label><label>Amount (₹)<input type="number" min="1" step="0.01" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} placeholder="0"/></label><label>Paid via<select value={expensePayment} onChange={e => setExpensePayment(e.target.value as Expense['payment'])}><option>Cash</option><option>UPI</option><option>Card</option></select></label><button className="primary-button" onClick={addExpense}>＋ Add expense</button></div><div className="expense-list">{reportExpenses.length ? reportExpenses.map(expense => <div className="expense-row" key={expense.id}><div><b>{expense.description}</b><small>{expense.category} · {expense.date} · {expense.payment}</small></div><strong>{money(expense.amount)}</strong><button aria-label="Delete expense" title="Delete expense" onClick={() => removeExpense(expense.id)}>×</button></div>) : <p className="expense-empty">No expenses recorded for this period.</p>}</div><small className="expense-disclaimer">This is a cash-flow estimate based on payments marked Paid and expenses entered here. It is not a full accounting profit calculation.</small></section><section className="content-card"><div className="card-heading"><div><h2>Top selling items</h2><p>Quantity sold across selected history</p></div></div>{popularItems.map(item => <div className="popular-item report-item" key={item.id}><span className="popular-rank">•</span><div><b>{item.name}</b><small>{item.category}</small></div><strong>{item.sold} sold</strong></div>)}</section></div>}
      </div>
    </main>
    {notice && <div className="toast"><span>✓</span>{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
    {showCheckout && <div className="modal-backdrop" onClick={() => setShowCheckout(false)}><div className="checkout-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowCheckout(false)}><X/></button><div className="modal-icon"><ShoppingBag/></div><h2>Review your order</h2><p>Confirm the order details before saving it.</p><div className="review-row"><span>Order type</span><b>{orderType}{orderType === 'Dine in' ? ` · ${table}` : ''}</b></div><div className="review-row"><span>Items</span><b>{cart.reduce((sum, item) => sum + item.quantity, 0)}</b></div><div className="review-row"><span>Payment method</span><b>{payment}</b></div><div className="checkout-customer-fields"><label className="editor-label">Customer name (optional)<input value={checkoutCustomerName} onChange={e => setCheckoutCustomerName(e.target.value)} placeholder="Guest name" maxLength={60}/></label><label className="editor-label">Mobile number (optional)<input value={checkoutCustomerPhone} onChange={e => setCheckoutCustomerPhone(e.target.value.replace(/[^0-9+ -]/g, '').slice(0,16))} placeholder="10-digit mobile number" inputMode="tel"/></label><small>Use the mobile number to recognise repeat visits. Details are saved with this order.</small>{checkoutCustomerPhone.replace(/\D/g, '').length >= 10 && <div className="loyalty-checkout"><div><span>Available loyalty points</span><b>{availableLoyaltyPoints} pts</b></div><label className="editor-label">Redeem points (1 point = ₹1)<input type="number" min="0" max={availableLoyaltyPoints} step="1" value={checkoutRedeemPoints} onChange={e => setCheckoutRedeemPoints(e.target.value)} /></label><small>Earn 1 point for every ₹100 spent. Points are linked to the mobile number.</small></div>}</div><div className="review-row"><span>Subtotal + estimated GST</span><b>{money(subtotal + tax)}</b></div>{loyaltyDiscount > 0 && <div className="review-row loyalty-discount-row"><span>Loyalty discount</span><b>−{money(loyaltyDiscount)}</b></div>}<div className="review-total"><span>Total to pay</span><strong>{money(total)}</strong></div><button className="checkout-button" onClick={finishOrder}>Confirm & create order</button><small>Order is saved in this browser for this preview.</small></div></div>}
    {selectedReceipt && <div className="modal-backdrop receipt-backdrop" onClick={() => setSelectedReceipt(null)}><section className="receipt-modal" onClick={e => e.stopPropagation()}><div className="receipt-toolbar"><span>Receipt preview</span><div>{selectedReceipt.paymentStatus !== 'Paid' && <button className="receipt-print-button" onClick={() => markOrderPaid(selectedReceipt.id)}>Receive payment</button>}<button className="receipt-close" onClick={() => setSelectedReceipt(null)}>Close</button><button className="receipt-print-button" onClick={() => window.print()}>Print / Save PDF</button></div></div><div className="receipt-paper"><header className="receipt-brand"><div className="receipt-logo">MRK</div><h2>MRK Biryani</h2><p>Thank you for dining with us!</p></header><div className="receipt-rule"/><div className="receipt-meta"><div><span>Receipt / Order</span><b>{selectedReceipt.id}</b></div><div><span>Date & time</span><b>{new Date(selectedReceipt.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</b></div><div><span>Order type</span><b>{selectedReceipt.type === 'Dine in' ? `Dine in · ${selectedReceipt.table}` : 'Takeaway'}</b></div><div><span>Payment method</span><b>{selectedReceipt.payment}</b></div><div><span>Payment status</span><b>{selectedReceipt.paymentStatus === 'Paid' ? 'PAID' : 'UNPAID'}</b></div></div><div className="receipt-rule"/><div className="receipt-items"><div className="receipt-items-head"><span>ITEM</span><span>QTY</span><span>AMOUNT</span></div>{selectedReceipt.items.map(item => <div className="receipt-item" key={item.id}><span>{item.name}<small>{money(item.price)} each</small></span><b>{item.quantity}</b><strong>{money(item.price * item.quantity)}</strong></div>)}</div><div className="receipt-rule"/><div className="receipt-totals"><div><span>Subtotal</span><b>{money(selectedReceipt.subtotal)}</b></div><div><span>Estimated tax (5%)</span><b>{money(selectedReceipt.tax)}</b></div><div className="receipt-grand"><strong>TOTAL</strong><strong>{money(selectedReceipt.total)}</strong></div></div><footer className="receipt-thanks"><b>We appreciate your visit.</b><span>Please visit again!</span><small>This is a POS receipt. Tax amount is an estimate.</small></footer></div></section></div>}
    {menuModal && <div className="modal-backdrop" onClick={() => setMenuModal(false)}><div className="checkout-modal menu-editor" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setMenuModal(false)}><X/></button><div className="modal-icon"><Utensils/></div><h2>{editing ? 'Edit menu item' : 'Add menu item'}</h2><p>Update your restaurant menu catalogue.</p><label className="editor-label">Item name<input value={draftName} onChange={e => setDraftName(e.target.value)} placeholder="e.g. Chicken Dum Biryani"/></label><label className="editor-label">Category<select value={draftCategory} onChange={e => setDraftCategory(e.target.value)}>{categories.filter(c => c !== 'All items').map(c => <option key={c}>{c}</option>)}</select></label><label className="editor-label">Price (₹)<input type="number" min="1" value={draftPrice} onChange={e => setDraftPrice(e.target.value)}/></label><label className="editor-label">Label (optional)<input value={draftTag} onChange={e => setDraftTag(e.target.value)} placeholder="Popular, Chef pick..."/></label><button className="checkout-button" disabled={!draftName.trim() || Number(draftPrice) <= 0} onClick={saveMenuItem}>{editing ? 'Save changes' : 'Add to menu'}</button></div></div>}
  </div>
}

function Status({ status }: { status: Order['status'] }) { return <span className={`status-pill ${status.toLowerCase()}`}>{status}</span> }
function Empty({ icon, title, text, action, onClick }: { icon: ReactNode; title: string; text: string; action: string; onClick: () => void }) { return <div className="empty-state"><div>{icon}</div><h3>{title}</h3><p>{text}</p><button className="primary-button" onClick={onClick}>{action}</button></div> }
