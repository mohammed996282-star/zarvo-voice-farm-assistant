import { useEffect, useMemo, useState, type ReactNode } from 'react'
import './App.css'

type Crop = { id: number; name: string; date: string; stage: string; variety: string; area: string; harvest: string }
type Expense = { id: number; title: string; amount: number; date: string }
type Reminder = { id: number; title: string; date: string; done: boolean }
type Income = { id: number; title: string; amount: number; date: string }
type ChatMessage = { id: number; role: 'user' | 'zarvo'; text: string }

const initialCrops: Crop[] = [
  { id: 1, name: 'Coconut', date: '2026-10-12', stage: 'Growing', variety: 'West Coast Tall', area: '1 acre', harvest: '2027-10-12' },
  { id: 2, name: 'Banana', date: '2026-11-02', stage: 'Vegetative', variety: 'Nendran', area: '0.5 acre', harvest: '2027-05-02' },
  { id: 3, name: 'Tomato', date: '2026-11-15', stage: 'Flowering', variety: 'Local', area: '0.1 acre', harvest: '2027-02-15' },
]
const emptyCrop = (): Omit<Crop, 'id'> => ({ name: '', date: new Date().toISOString().slice(0, 10), stage: 'Newly planted', variety: '', area: '', harvest: '' })
function readStorage<T>(key: string, fallback: T): T {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) as T : fallback } catch { return fallback }
}
const money = (value: number) => `₹${value.toLocaleString('en-IN')}`

function App() {
  const [crops, setCrops] = useState<Crop[]>(() => readStorage('zarvo-crops', initialCrops))
  const [expenses, setExpenses] = useState<Expense[]>(() => readStorage('zarvo-expenses', []))
  const [income, setIncome] = useState<Income[]>(() => readStorage('zarvo-income', []))
  const [diary, setDiary] = useState<string[]>(() => readStorage('zarvo-diary', []))
  const [reminders, setReminders] = useState<Reminder[]>(() => readStorage('zarvo-reminders', []))
  const [language, setLanguage] = useState('en-IN')
  const [activePage, setActivePage] = useState('Overview')
  const [message, setMessage] = useState('Your farm companion is ready. What would you like to record?')
  const [command, setCommand] = useState('')
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([{ id: 1, role: 'zarvo', text: 'Hey! 👋 I’m Zarvo, your farm buddy. How are you doing today? What’s happening on your farm?' }])
  const [listening, setListening] = useState(false)
  const [thinking, setThinking] = useState(false)
  const [showCropForm, setShowCropForm] = useState(false)
  const [editingCrop, setEditingCrop] = useState<number | null>(null)
  const [cropForm, setCropForm] = useState<Omit<Crop, 'id'>>(emptyCrop())
  const [reminderTitle, setReminderTitle] = useState('')
  const [reminderDate, setReminderDate] = useState(new Date().toISOString().slice(0, 10))
  const [expenseTitle, setExpenseTitle] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [incomeTitle, setIncomeTitle] = useState('')
  const [incomeAmount, setIncomeAmount] = useState('')

  useEffect(() => { localStorage.setItem('zarvo-crops', JSON.stringify(crops)) }, [crops])
  useEffect(() => { localStorage.setItem('zarvo-expenses', JSON.stringify(expenses)) }, [expenses])
  useEffect(() => { localStorage.setItem('zarvo-income', JSON.stringify(income)) }, [income])
  useEffect(() => { localStorage.setItem('zarvo-diary', JSON.stringify(diary)) }, [diary])
  useEffect(() => { localStorage.setItem('zarvo-reminders', JSON.stringify(reminders)) }, [reminders])

  const totalExpenses = useMemo(() => expenses.reduce((sum, item) => sum + item.amount, 0), [expenses])
  const totalIncome = useMemo(() => income.reduce((sum, item) => sum + item.amount, 0), [income])
  const profit = totalIncome - totalExpenses
  const pendingReminders = reminders.filter(item => !item.done)
  const navItems = [
    ['Overview', '▦'], ['My Crops', '♧'], ['Farm Diary', '▤'], ['Finance', '₹'], ['Reminders', '◷'], ['Voice Assistant', '◉'],
  ]

  const speak = (text: string) => {
    setMessage(text)
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = language
      window.speechSynthesis.speak(utterance)
    }
  }
  const addDiary = (text: string) => setDiary(previous => [`${new Date().toLocaleString()}: ${text}`, ...previous])
  const saveCrop = () => {
    if (!cropForm.name.trim()) { alert('Please enter a crop name.'); return }
    if (editingCrop !== null) {
      setCrops(previous => previous.map(crop => crop.id === editingCrop ? { ...crop, ...cropForm } : crop))
      speak(`${cropForm.name} details updated.`)
    } else {
      setCrops(previous => [{ id: Date.now(), ...cropForm }, ...previous])
      speak(`${cropForm.name} added to your farm.`)
    }
    setShowCropForm(false); setEditingCrop(null); setCropForm(emptyCrop())
  }
  const editCrop = (crop: Crop) => {
    setCropForm({ name: crop.name, date: crop.date, stage: crop.stage, variety: crop.variety || '', area: crop.area || '', harvest: crop.harvest || '' })
    setEditingCrop(crop.id); setShowCropForm(true); setActivePage('My Crops')
  }
  const deleteCrop = (id: number) => {
    if (window.confirm('Delete this crop record?')) setCrops(previous => previous.filter(crop => crop.id !== id))
  }
  const addExpense = (amount: number, title: string) => setExpenses(previous => [{ id: Date.now(), title, amount, date: new Date().toISOString().slice(0, 10) }, ...previous])
  const addReminder = (title: string, date: string) => {
    if (!title.trim()) { speak('Please enter a reminder title.'); return }
    setReminders(previous => [{ id: Date.now(), title: title.trim(), date, done: false }, ...previous])
    setReminderTitle(''); setReminderDate(new Date().toISOString().slice(0, 10)); speak('Farm reminder saved.')
  }
  // Send ordinary conversation and farming questions to the Gemini backend.
  // Only the minimum farm records needed for a useful answer are shared.
  const askZarvoAI = async (userMessage: string) => {
    setThinking(true)
    try {
      const response = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          farmData: {
            crops: crops.map(({ name, date, stage, variety, area, harvest }) => ({ name, date, stage, variety, area, harvest })),
            expenses: expenses.slice(0, 30).map(({ title, amount, date }) => ({ title, amount, date })),
            income: income.slice(0, 30).map(({ title, amount, date }) => ({ title, amount, date })),
            reminders: reminders.slice(0, 20).map(({ title, date, done }) => ({ title, date, done })),
            totals: { totalIncome, totalExpenses, netBalance: totalIncome - totalExpenses }
          }
        })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'AI request failed')
      const answer = typeof data.reply === 'string' && data.reply.trim()
        ? data.reply.trim()
        : 'Sorry, I could not prepare a reply. Please try again.'
      setChatMessages(previous => [...previous, { id: Date.now(), role: 'zarvo', text: answer }])
      speak(answer)
    } catch (error) {
      console.error('ZARVO AI error:', error)
      const answer = 'I’m having trouble connecting to my AI brain right now. Please check that the ZARVO server is running on port 3000 and try again.'
      setChatMessages(previous => [...previous, { id: Date.now(), role: 'zarvo', text: answer }])
      speak(answer)
    } finally {
      setThinking(false)
    }
  }

  const processCommand = (raw: string) => {
    const original = raw.trim()
    const text = original.toLowerCase()
    if (!original) return
    setCommand('')
    setChatMessages(previous => [...previous, { id: Date.now(), role: 'user', text: original }])
    const reply = (answer: string) => {
      setChatMessages(previous => [...previous, { id: Date.now() + 1, role: 'zarvo', text: answer }])
      speak(answer)
    }

    // Farm actions. These update the saved records in this browser.
    if (/\b(add|plant|new crop)\b/.test(text)) {
      const names = ['tomato', 'banana', 'coconut', 'pepper', 'paddy', 'rice', 'chilli', 'arecanut', 'brinjal', 'okra', 'mango', 'tapioca']
      const matched = names.find(name => text.includes(name))
      if (!matched) { reply('Sure! Which crop would you like to add? For example, you can say “Add tomato crop”.'); return }
      const name = matched === 'rice' ? 'Paddy' : matched === 'chilli' ? 'Green Chilli' : matched[0].toUpperCase() + matched.slice(1)
      setCrops(previous => [{ id: Date.now(), name, date: new Date().toISOString().slice(0, 10), stage: 'Newly planted', variety: '', area: '', harvest: '' }, ...previous])
      addDiary(`Added ${name} crop`); reply(`Done! 🌱 I’ve added ${name} to your crop records. Would you like to add its variety or land area too?`); return
    }
    if (text.includes('spent') || text.includes('expense')) {
      const match = text.match(/\d+/)
      if (!match) { reply('Of course. How much did you spend? Tell me the amount in rupees, like “I spent 500 rupees on fertiliser”.'); return }
      const amount = Number(match[0]); const title = original.replace(/\d+/g, '').replace(/rupees|rupee|rs\.?/ig, '').trim() || 'Farm expense'
      addExpense(amount, title); addDiary(`Recorded expense: ${title}, ₹${amount}`); reply(`Got it! I’ve recorded ₹${amount} for ${title}. Your total recorded farm expenses are ₹${totalExpenses + amount}.`); return
    }
    if (text.includes('total income') || text.includes('how much did i earn') || text.includes('how much income') || text.includes('income so far')) {
      reply(`Your recorded income is ${money(totalIncome)} from ${income.length} income entries. Your current net balance is ${money(profit)}.`)
      setActivePage('Finance')
      return
    }
    // Record farm income from natural voice phrases such as:
    // "I sold bananas for 2500 rupees", "earned 3000 from coconut sales".
    if (/\b(sold|sale|sales|earned|received|got|income|revenue)\b/.test(text)) {
      const match = text.match(/\d[\d,]*/)
      if (!match) { reply('Sure! How much money did you receive? For example, say “I sold bananas for 2500 rupees”.'); return }
      const amount = Number(match[0].replace(/,/g, ''))
      if (!Number.isFinite(amount) || amount <= 0) { reply('Please tell me a valid amount, like “Sold bananas for 2500 rupees”.'); return }
      const title = original
        .replace(/\d[\d,]*/g, '')
        .replace(/\b(i|we|my|our|farm|today|yesterday|sold|sale|sales|earned|received|got|income|revenue|from|for|rupees|rupee|rs\.?|inr)\b/ig, '')
        .replace(/\s+/g, ' ')
        .trim() || 'Farm income'
      setIncome(previous => [{ id: Date.now(), title: `${title} sales`, amount, date: new Date().toISOString().slice(0, 10) }, ...previous])
      addDiary(`Recorded income: ${title} sales, ₹${amount}`)
      reply(`Brilliant! 🌾 I’ve recorded ₹${amount.toLocaleString('en-IN')} as income from ${title} sales. Your total recorded income is ₹${(totalIncome + amount).toLocaleString('en-IN')}.`)
      setActivePage('Finance')
      return
    }
    if (text.includes('remind') || text.includes('reminder')) {
      const title = original.replace(/remind me to|set a reminder to|reminder for|reminder/ig, '').replace(/tomorrow|today/ig, '').trim() || 'Farm activity'
      const date = new Date(); if (text.includes('tomorrow')) date.setDate(date.getDate() + 1)
      const due = date.toISOString().slice(0, 10)
      setReminders(previous => [{ id: Date.now(), title, date: due, done: false }, ...previous]); addDiary(`Created reminder: ${title}`)
      reply(`Reminder saved! 🔔 I’ll keep “${title}” in your reminder list for ${text.includes('tomorrow') ? 'tomorrow' : 'today'}.`); setActivePage('Reminders'); return
    }
    if (text.includes('show crops') || text.includes('my crops') || text.includes('how many crops')) {
      reply(crops.length ? `You currently have ${crops.length} crop records: ${crops.map(crop => crop.name).join(', ')}. Which one would you like to talk about?` : 'You haven’t added any crops yet. Shall we add your first crop?'); setActivePage('My Crops'); return
    }
    if (text.includes('show expenses') || text.includes('total expense') || text.includes('expense total') || text.includes('how much did i spend')) {
      reply(`Your recorded expenses total ${money(totalExpenses)}. You’ve recorded ${expenses.length} expense entries. Want to add another expense?`); setActivePage('Finance'); return
    }
    if (text.includes('diary') || text.includes('record activity')) {
      addDiary(original); reply('I’ve saved that in your farm diary. You can open Farm Diary to see your activity history.'); setActivePage('Farm Diary'); return
    }
    // Greetings, follow-up questions and general farming questions use the real AI chatbot.
    void askZarvoAI(original)
  }
  const startListening = () => {
    const browserWindow = window as typeof window & { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }
    const Recognition = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition
    if (!Recognition) { speak('Voice recognition is not supported here. Please use Google Chrome.'); return }
    const recognition = new Recognition()
    recognition.lang = language; recognition.continuous = false; recognition.interimResults = false
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => { setListening(false); speak('I could not hear you clearly. Please try again.') }
    recognition.onresult = (event: any) => { const transcript = event.results[0][0].transcript; setCommand(transcript); processCommand(transcript) }
    recognition.start()
  }

  const addManualExpense = () => {
    const amount = Number(expenseAmount)
    if (!expenseTitle.trim() || !amount || amount < 0) return
    addExpense(amount, expenseTitle.trim()); setExpenseTitle(''); setExpenseAmount('')
  }
  const addManualIncome = () => {
    const amount = Number(incomeAmount)
    if (!incomeTitle.trim() || !amount || amount < 0) return
    setIncome(previous => [{ id: Date.now(), title: incomeTitle.trim(), amount, date: new Date().toISOString().slice(0, 10) }, ...previous])
    setIncomeTitle(''); setIncomeAmount('')
  }
  const maxBar = Math.max(...expenses.slice(0, 6).map(x => x.amount), ...income.slice(0, 6).map(x => x.amount), 1)

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon">Z</div><div><h2>ZARVO</h2><span>FARM INTELLIGENCE</span></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(([name, icon]) => <button key={name} className={`nav-item ${activePage === name ? 'active' : ''}`} onClick={() => setActivePage(name)}><span className="nav-icon">{icon}</span>{name}</button>)}</nav>
      <div className="sidebar-bottom"><div className="avatar">F</div><div><strong>My Farm</strong><small>Personal workspace</small></div><span className="status-dot"/></div>
    </aside>

    <main className="main-content">
      <header className="topbar">
        <div><div className="eyebrow">FARM MANAGEMENT PLATFORM <span className="live-pill">● LIVE WORKSPACE</span></div><h1>{activePage === 'Overview' ? 'Farm overview' : activePage}</h1><p className="subheading">Your farm, clearly organised. Your work, always in control.</p></div>
        <div className="top-actions"><span className="date-chip">{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span><select value={language} onChange={e => setLanguage(e.target.value)} aria-label="Voice language"><option value="en-IN">English (IN)</option><option value="ml-IN">മലയാളം</option><option value="hi-IN">हिन्दी</option><option value="ta-IN">தமிழ்</option><option value="kn-IN">ಕನ್ನಡ</option></select></div>
      </header>

      {activePage === 'Overview' && <>
        <section className="hero">
          <div className="hero-copy"><span className="hero-kicker">✦ YOUR VOICE-POWERED FARM PARTNER</span><h2>Make every season<br/><em>count.</em></h2><p>Track crops, understand farm finances and stay ahead of every task — with a little help from your voice.</p><button className="primary-button" onClick={() => { setActivePage('Voice Assistant'); startListening() }}> <span>◉</span> Talk to Zarvo <span>↗</span></button></div>
          <div className="hero-visual"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-leaf">🌿</div><div className="hero-float float-a">✦ Crop insights</div><div className="hero-float float-b">◷ Tasks on track</div><div className="hero-stat"><small>FARM RECORDS</small><strong>{crops.length.toString().padStart(2, '0')}</strong><span>active crop entries</span></div></div>
        </section>
        <section className="metric-grid">
          <Metric label="Active crop records" value={String(crops.length)} note="Across your farm" icon="♧" trend="CROP PORTFOLIO"/>
          <Metric label="Total expenses" value={money(totalExpenses)} note="Recorded spending" icon="↘" trend="CASH OUTFLOW"/>
          <Metric label="Recorded income" value={money(totalIncome)} note="Sales and earnings" icon="↗" trend="CASH INFLOW"/>
          <Metric label="Net balance" value={money(profit)} note="Income minus expenses" icon="◈" trend="FARM FINANCE" positive={profit >= 0}/>
        </section>
        <section className="dashboard-grid">
          <div className="surface crop-overview"><div className="section-heading"><div><span className="eyebrow">FIELD OVERVIEW</span><h3>Your crops</h3></div><button className="link-button" onClick={() => setActivePage('My Crops')}>Manage crops ↗</button></div>
            {crops.length ? crops.slice(0, 4).map(crop => <CropLine key={crop.id} crop={crop}/>) : <Empty text="No crops yet. Add your first crop to get started."/>}
          </div>
          <div className="surface assistant-card"><div className="section-heading"><div><span className="eyebrow">VOICE INTERFACE</span><h3>Ask Zarvo</h3></div><span className="ready-tag">● READY</span></div><div className={`assistant-orb ${listening ? 'is-listening' : ''}`}><span>◉</span></div><p className="assistant-hint">{listening ? 'Listening... speak clearly' : message}</p><button className="voice-button" onClick={startListening}>◉ &nbsp; {listening ? 'Listening...' : 'Start speaking'}</button><div className="quick-commands"><span>TRY A COMMAND</span><button onClick={() => processCommand('Add tomato crop')}>“Add tomato crop”</button><button onClick={() => processCommand('Show my crops')}>“Show my crops”</button></div></div>
        </section>
        <section className="dashboard-grid lower-dashboard">
          <div className="surface"><div className="section-heading"><div><span className="eyebrow">FINANCIAL SNAPSHOT</span><h3>Money movement</h3></div><button className="link-button" onClick={() => setActivePage('Finance')}>View finance ↗</button></div><div className="finance-legend"><span><i className="legend-income"/> Income</span><span><i className="legend-expense"/> Expenses</span></div><div className="bar-chart">{Array.from({ length: 6 }, (_, i) => { const e = expenses[i]?.amount || 0; const inc = income[i]?.amount || 0; return <div className="bar-group" key={i}><div className="bars"><span className="bar income-bar" style={{ height: `${Math.max(4, inc / maxBar * 100)}%` }}/><span className="bar expense-bar" style={{ height: `${Math.max(4, e / maxBar * 100)}%` }}/></div><small>{['Latest', '2nd', '3rd', '4th', '5th', '6th'][i]}</small></div> })}</div><p className="chart-footnote">Latest six recorded transactions · illustrative comparison</p></div>
          <div className="surface"><div className="section-heading"><div><span className="eyebrow">UP NEXT</span><h3>Farm reminders</h3></div><button className="link-button" onClick={() => setActivePage('Reminders')}>All reminders ↗</button></div>{pendingReminders.length ? pendingReminders.slice(0, 4).map(item => <div className="reminder-line" key={item.id}><span className="reminder-icon">◷</span><div><strong>{item.title}</strong><small>{item.date}</small></div><span className="pending-tag">PENDING</span></div>) : <Empty text="Your upcoming farm tasks will appear here."/>}</div>
        </section>
      </>}

      {activePage === 'My Crops' && <section className="surface page-surface"><div className="section-heading"><div><span className="eyebrow">FIELD REGISTER</span><h3>Crop management</h3><p className="section-description">Keep every crop record, variety and growth stage in one place.</p></div><button className="primary-button compact" onClick={() => { setEditingCrop(null); setCropForm(emptyCrop()); setShowCropForm(true) }}>＋ Add crop</button></div>
        {showCropForm && <div className="form-panel"><h4>{editingCrop !== null ? 'Update crop details' : 'Add a crop record'}</h4><div className="form-grid"><Field label="Crop name *"><input placeholder="e.g. Tomato" value={cropForm.name} onChange={e => setCropForm({ ...cropForm, name: e.target.value })}/></Field><Field label="Variety"><input placeholder="e.g. Nendran" value={cropForm.variety} onChange={e => setCropForm({ ...cropForm, variety: e.target.value })}/></Field><Field label="Planting date"><input type="date" value={cropForm.date} onChange={e => setCropForm({ ...cropForm, date: e.target.value })}/></Field><Field label="Growth stage"><select value={cropForm.stage} onChange={e => setCropForm({ ...cropForm, stage: e.target.value })}>{['Newly planted','Germination','Vegetative','Growing','Flowering','Fruiting','Ready for harvest','Harvested'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Land area"><input placeholder="e.g. 0.5 acre" value={cropForm.area} onChange={e => setCropForm({ ...cropForm, area: e.target.value })}/></Field><Field label="Expected harvest"><input type="date" value={cropForm.harvest} onChange={e => setCropForm({ ...cropForm, harvest: e.target.value })}/></Field></div><div className="form-actions"><button className="primary-button compact" onClick={saveCrop}>Save crop</button><button className="secondary-button" onClick={() => { setShowCropForm(false); setEditingCrop(null) }}>Cancel</button></div></div>}
        <div className="crop-card-grid">{crops.map(crop => <div className="crop-card" key={crop.id}><div className="crop-card-top"><div className="crop-emblem">♧</div><span className="stage-pill">{crop.stage}</span></div><h4>{crop.name}</h4><p>{crop.variety || 'Variety not specified'}</p><div className="crop-meta"><span>▧ Planted <b>{crop.date}</b></span><span>⌖ Area <b>{crop.area || 'Not set'}</b></span><span>◷ Harvest <b>{crop.harvest || 'Not set'}</b></span></div><div className="growth-track"><span style={{ width: `${crop.stage === 'Harvested' ? 100 : crop.stage === 'Ready for harvest' ? 90 : crop.stage === 'Fruiting' ? 75 : crop.stage === 'Flowering' ? 60 : crop.stage === 'Growing' ? 45 : crop.stage === 'Vegetative' ? 30 : 15}%` }}/></div><div className="crop-card-actions"><button className="link-button" onClick={() => editCrop(crop)}>Edit record</button><button className="danger-link" onClick={() => deleteCrop(crop.id)}>Delete</button></div></div>)}</div>{!crops.length && <Empty text="No crop records yet. Add your first crop."/>}
      </section>}

      {activePage === 'Farm Diary' && <section className="surface page-surface"><div className="section-heading"><div><span className="eyebrow">ACTIVITY HISTORY</span><h3>Farm diary</h3><p className="section-description">A running record of what happens on your farm.</p></div></div>{diary.length ? <div className="timeline">{diary.map((entry, index) => <div className="timeline-entry" key={index}><span className="timeline-dot"/><p>{entry}</p></div>)}</div> : <Empty text="No diary entries yet. Use the voice assistant to record an activity."/>}</section>}

      {activePage === 'Finance' && <section className="page-surface"><div className="metric-grid finance-metrics"><Metric label="Total income" value={money(totalIncome)} note="Recorded earnings" icon="↗" trend="CASH INFLOW"/><Metric label="Total expenses" value={money(totalExpenses)} note="Recorded spending" icon="↘" trend="CASH OUTFLOW"/><Metric label="Net balance" value={money(profit)} note="Income less expenses" icon="◈" trend="NET POSITION" positive={profit >= 0}/></div><div className="finance-grid"><div className="surface"><span className="eyebrow">RECORD A TRANSACTION</span><h3>Add income</h3><div className="inline-form"><input placeholder="e.g. Banana sales" value={incomeTitle} onChange={e => setIncomeTitle(e.target.value)}/><input type="number" min="1" placeholder="Amount ₹" value={incomeAmount} onChange={e => setIncomeAmount(e.target.value)}/><button className="primary-button compact" onClick={addManualIncome}>Add income</button></div><h3 className="subform-title">Add expense</h3><div className="inline-form"><input placeholder="e.g. Fertiliser" value={expenseTitle} onChange={e => setExpenseTitle(e.target.value)}/><input type="number" min="1" placeholder="Amount ₹" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)}/><button className="primary-button compact" onClick={addManualExpense}>Add expense</button></div></div><div className="surface"><span className="eyebrow">FINANCIAL HEALTH</span><h3>Net position</h3><div className="profit-number">{money(profit)}</div><p className="section-description">Calculated from income and expenses entered in this workspace.</p><div className="finance-progress"><span style={{ width: `${totalIncome + totalExpenses ? Math.max(3, totalIncome / (totalIncome + totalExpenses) * 100) : 0}%` }}/></div><small className="muted">Income share of all recorded movement</small></div></div><div className="finance-grid"><TransactionList title="Income records" items={income} onDelete={id => setIncome(prev => prev.filter(x => x.id !== id))}/><TransactionList title="Expense records" items={expenses} onDelete={id => setExpenses(prev => prev.filter(x => x.id !== id))}/></div></section>}

      {activePage === 'Reminders' && <section className="surface page-surface"><div className="section-heading"><div><span className="eyebrow">TASK PLANNER</span><h3>Farm reminders</h3><p className="section-description">Plan important work and mark tasks complete when done.</p></div><span className="ready-tag">{pendingReminders.length} OPEN TASKS</span></div><div className="form-panel"><div className="form-grid reminder-form"><Field label="Task or activity"><input value={reminderTitle} onChange={e => setReminderTitle(e.target.value)} placeholder="e.g. Water the tomato plants"/></Field><Field label="Due date"><input type="date" value={reminderDate} onChange={e => setReminderDate(e.target.value)}/></Field><button className="primary-button compact" onClick={() => addReminder(reminderTitle, reminderDate)}>＋ Add reminder</button></div></div>{reminders.length ? reminders.map(item => <div className={`task-row ${item.done ? 'task-done' : ''}`} key={item.id}><span className="task-check">{item.done ? '✓' : '◷'}</span><div><strong>{item.title}</strong><small>{item.date} · {item.done ? 'Completed' : 'Pending'}</small></div><div className="task-actions"><button className="link-button" onClick={() => setReminders(prev => prev.map(r => r.id === item.id ? { ...r, done: !r.done } : r))}>{item.done ? 'Undo' : 'Complete'}</button><button className="danger-link" onClick={() => setReminders(prev => prev.filter(r => r.id !== item.id))}>Delete</button></div></div>) : <Empty text="No reminders yet. Add a task or say “Remind me to water tomorrow”."/>}</section>}

      {activePage === 'Voice Assistant' && <section className="surface page-surface voice-page"><div className="section-heading"><div><span className="eyebrow">HANDS-FREE FARM RECORDING</span><h3>Voice assistant</h3><p className="section-description">Speak a command or type it below. Use Chrome for browser voice recognition.</p></div><span className="ready-tag">● {listening ? 'LISTENING' : 'READY'}</span></div><div className="chat-window" aria-live="polite">{chatMessages.map(item => <div key={item.id} className={`chat-message ${item.role === 'user' ? 'from-user' : 'from-zarvo'}`}><span className="chat-avatar">{item.role === 'user' ? '🙂' : '🌱'}</span><div><small>{item.role === 'user' ? 'YOU' : 'ZARVO'}</small><p>{item.text}</p></div></div>)}{thinking && <div className="chat-message from-zarvo"><span className="chat-avatar">🌱</span><div><small>ZARVO</small><p>Thinking… 💭</p></div></div>}</div><div className={`assistant-orb large-orb ${listening ? 'is-listening' : ''}`}>◉</div><p className="assistant-hint">{listening ? 'I’m listening… go ahead!' : (thinking ? 'Thinking… preparing a helpful reply.' : 'Talk to me naturally, or type a message below.')}</p><button className="voice-button" onClick={startListening}>◉ &nbsp; {listening ? 'Listening...' : 'Talk to Zarvo'}</button><div className="manual-entry"><input value={command} onChange={e => setCommand(e.target.value)} onKeyDown={e => e.key === 'Enter' && processCommand(command)} placeholder="Say hi, ask me something, or add a crop…"/><button className="primary-button compact" onClick={() => processCommand(command)}>Send</button></div><div className="command-examples"><span>YOU CAN SAY</span><button onClick={() => processCommand('Hi Zarvo')}>Hi Zarvo</button><button onClick={() => processCommand('How are you?')}>How are you?</button><button onClick={() => processCommand('Add tomato crop')}>Add tomato crop</button><button onClick={() => processCommand('I spent 500 rupees on fertilizer')}>I spent 500 rupees on fertiliser</button><button onClick={() => processCommand('I sold bananas for 2500 rupees')}>I sold bananas for 2500 rupees</button><button onClick={() => processCommand('Remind me to water tomorrow')}>Remind me to water tomorrow</button><button onClick={() => processCommand('Show my crops')}>Show my crops</button></div></section>}
      <footer> ZARVO <span>·</span> FARM INTELLIGENCE FOR EVERY GROWER</footer>
    </main>
    <button
      className={`global-voice-button${listening ? ' is-listening' : ''}`}
      onClick={startListening}
      aria-label={listening ? 'Listening to your voice' : 'Talk to Zarvo'}
      title={listening ? 'Listening…' : 'Talk to Zarvo'}
    >
      <span className="global-voice-icon">🎙️</span>
      <span className="global-voice-label">{listening ? 'Listening…' : 'Talk to Zarvo'}</span>
    </button>
  </div>
}

function Metric({ label, value, note, icon, trend, positive = true }: { label: string; value: string; note: string; icon: string; trend: string; positive?: boolean }) {
  return <div className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className="metric-trend">{trend}</span></div><p>{label}</p><strong className={!positive ? 'negative-value' : ''}>{value}</strong><small>{note}</small></div>
}
function CropLine({ crop }: { crop: Crop }) {
  return <div className="crop-line"><div className="crop-mini-icon">♧</div><div className="crop-line-info"><strong>{crop.name}</strong><small>{crop.variety || 'Variety not specified'} · {crop.area || 'Area not set'}</small></div><span className="stage-pill">{crop.stage}</span></div>
}
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Empty({ text }: { text: string }) { return <div className="empty-block"><span>✧</span><p>{text}</p></div> }
function TransactionList({ title, items, onDelete }: { title: string; items: { id: number; title: string; amount: number; date: string }[]; onDelete: (id: number) => void }) {
  return <div className="surface"><div className="section-heading"><h3>{title}</h3></div>{items.length ? items.map(item => <div className="transaction-row" key={item.id}><div><strong>{item.title}</strong><small>{item.date}</small></div><b>{money(item.amount)}</b><button className="danger-link" onClick={() => onDelete(item.id)}>Delete</button></div>) : <Empty text="No transactions recorded yet."/>}</div>
}
export default App
