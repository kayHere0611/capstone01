import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Wallet,
  TrendingDown,
  TrendingUp,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  Plus,
  Search,
  Trash2,
  Sparkles,
  Calendar,
  Edit3,
  Check,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
  ShieldCheck,
  Bot,
  ListOrdered,
  PlusCircle,
  MessageSquare,
  X,
  Send,
} from 'lucide-react';

import AiChatbotWidget from './AiChatbotWidget';


// --- COLORFUL CATEGORY CONFIGURATION ---
const CATEGORIES = [
  {
    id: 'food',
    label: 'Food & Dining',
    shortLabel: 'Food',
    icon: Utensils,
    colorHex: '#fb7185',
    gradient: 'from-orange-400 to-rose-500',
    badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    pillActive:
      'bg-gradient-to-r from-orange-500 to-rose-500 text-white border-transparent shadow-lg shadow-rose-500/25',
    defaultLimit: 10000,
  },
  {
    id: 'transport',
    label: 'Transport & Fuel',
    shortLabel: 'Transport',
    icon: Car,
    colorHex: '#38bdf8',
    gradient: 'from-cyan-400 to-blue-500',
    badgeBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    pillActive:
      'bg-gradient-to-r from-cyan-500 to-blue-500 text-white border-transparent shadow-lg shadow-cyan-500/25',
    defaultLimit: 6000,
  },
  {
    id: 'shopping',
    label: 'Shopping & Lifestyle',
    shortLabel: 'Shopping',
    icon: ShoppingBag,
    colorHex: '#e879f9',
    gradient: 'from-purple-400 to-fuchsia-500',
    badgeBg: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40',
    pillActive:
      'bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white border-transparent shadow-lg shadow-fuchsia-500/25',
    defaultLimit: 9000,
  },
  {
    id: 'bills',
    label: 'Bills & Utilities',
    shortLabel: 'Bills',
    icon: Receipt,
    colorHex: '#fbbf24',
    gradient: 'from-amber-400 to-yellow-500',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    pillActive:
      'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 border-transparent shadow-lg shadow-amber-500/25',
    defaultLimit: 10000,
  },
  {
    id: 'entertainment',
    label: 'Entertainment',
    shortLabel: 'Entertainment',
    icon: Film,
    colorHex: '#818cf8',
    gradient: 'from-indigo-400 to-pink-500',
    badgeBg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    pillActive:
      'bg-gradient-to-r from-indigo-500 to-pink-500 text-white border-transparent shadow-lg shadow-indigo-500/25',
    defaultLimit: 5000,
  },
];

// --- SAMPLE TRANSACTIONS ---
const INITIAL_TRANSACTIONS = [
  {
    id: 'tx-1',
    title: 'Zomato Dinner — Butter Chicken & Naan',
    amount: 640,
    category: 'food',
    type: 'expense',
    date: new Date().toISOString().split('T')[0],
  },
  {
    id: 'tx-2',
    title: 'Uber Premier — BKC Office Commute',
    amount: 420,
    category: 'transport',
    type: 'expense',
    date: new Date().toISOString().split('T')[0],
  },
  {
    id: 'tx-3',
    title: 'Airtel Fiber & Electricity Bill',
    amount: 3450,
    category: 'bills',
    type: 'expense',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
  },
  {
    id: 'tx-4',
    title: 'Uniqlo Weekend Apparel',
    amount: 2890,
    category: 'shopping',
    type: 'expense',
    date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
  },
  {
    id: 'tx-5',
    title: 'PVR IMAX Movie + Popcorn',
    amount: 1150,
    category: 'entertainment',
    type: 'expense',
    date: new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0],
  },
  {
    id: 'tx-6',
    title: 'Starbucks Iced Latte & Croissant',
    amount: 580,
    category: 'food',
    type: 'expense',
    date: new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0],
  },
];

export default function App() {
  // Bottom Footer Navigation Tab: 'transactions' | 'analysis' | 'add'
  const [activeTab, setActiveTab] = useState('transactions');

  // Persistent Monthly Budget State
  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const saved = localStorage.getItem('spendglow_budget');
    return saved ? Number(saved) : 40000;
  });
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(monthlyBudget));

  // Persistent Transactions State
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('spendglow_txs');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  // Quick-Add Form State
  const [txType, setTxType] = useState('expense');
  const [titleInput, setTitleInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('food');
  const [dateInput, setDateInput] = useState(
    () => new Date().toISOString().split('T')[0]
  );

  // Filtering & Search State
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [toast, setToast] = useState(null);

  // Floating AI Assistant Chatbot State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: "Hi! I'm SpendGlow AI. Ask me about your top expenses, daily safe-to-spend allowance, or how to save more this month!",
    },
  ]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('spendglow_budget', String(monthlyBudget));
  }, [monthlyBudget]);

  useEffect(() => {
    localStorage.setItem('spendglow_txs', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatOpen]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const formatINR = (num) => `₹${Math.round(num).toLocaleString('en-IN')}`;

  // --- FINANCIAL METRICS CALCULATIONS ---
  const metrics = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);

    const extraIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const effectiveBudget = monthlyBudget + extraIncome;
    const remainingBudget = effectiveBudget - totalSpent;
    const percentUsed =
      effectiveBudget > 0
        ? Math.min(100, Math.round((totalSpent / effectiveBudget) * 100))
        : 0;

    const now = new Date();
    const lastDayOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0
    ).getDate();
    const daysLeft = Math.max(1, lastDayOfMonth - now.getDate() + 1);
    const dailySafeToSpend = Math.max(0, Math.round(remainingBudget / daysLeft));

    const categoryTotals = CATEGORIES.map((cat) => {
      const catExpenses = expenses.filter((t) => t.category === cat.id);
      const spent = catExpenses.reduce((sum, t) => sum + t.amount, 0);
      const shareOfTotal = totalSpent > 0 ? (spent / totalSpent) * 100 : 0;
      const limitUsage = Math.round((spent / cat.defaultLimit) * 100);
      return {
        ...cat,
        spent,
        txCount: catExpenses.length,
        shareOfTotal,
        limitUsage,
      };
    });

    const topCategory = [...categoryTotals].sort((a, b) => b.spent - a.spent)[0];
    const foodDeliveryCount = expenses.filter(
      (t) =>
        t.category === 'food' &&
        /zomato|swiggy|starbucks|cafe|coffee|restaurant/i.test(t.title)
    ).length;

    return {
      totalSpent,
      extraIncome,
      effectiveBudget,
      remainingBudget,
      percentUsed,
      daysLeft,
      dailySafeToSpend,
      categoryTotals,
      topCategory,
      foodDeliveryCount,
    };
  }, [transactions, monthlyBudget]);

  // --- AI CHATBOT RESPONSE GENERATOR ---
  const generateBotReply = (promptText) => {
    const q = promptText.toLowerCase();

    if (q.includes('top') || q.includes('highest') || q.includes('most')) {
      if (!metrics.topCategory || metrics.topCategory.spent === 0) {
        return "You haven't logged any expenses yet. Tap 'Add Transaction' in the footer bar to record your first entry!";
      }
      const trim = Math.round(metrics.topCategory.spent * 0.2);
      return `Your highest spending category is ${metrics.topCategory.label} at ${formatINR(
        metrics.topCategory.spent
      )} (${Math.round(
        metrics.topCategory.shareOfTotal
      )}% of outflow). Trimming it by 20% saves ${formatINR(trim)}!`;
    }

    if (q.includes('safe') || q.includes('daily') || q.includes('budget') || q.includes('left')) {
      return `You have ${formatINR(
        Math.max(0, metrics.remainingBudget)
      )} remaining for the next ${
        metrics.daysLeft
      } days. Your Daily Safe-to-Spend limit is ${formatINR(
        metrics.dailySafeToSpend
      )}/day (${metrics.percentUsed}% of budget used).`;
    }

    if (q.includes('save') || q.includes('tip') || q.includes('advice')) {
      if (metrics.foodDeliveryCount >= 2) {
        return `I spotted ${metrics.foodDeliveryCount} cafe & delivery orders (Zomato/Swiggy/Starbucks). Swapping 2 delivery orders a week for home meals can save ~₹1,800/month!`;
      }
      const sweep = Math.round(Math.max(0, metrics.remainingBudget) * 0.25);
      return `You're pacing well! Consider sweeping 25% of your remaining surplus (${formatINR(
        sweep
      )}) into savings right now to lock in your monthly goal.`;
    }

    return `Summary: You've spent ${formatINR(
      metrics.totalSpent
    )} out of ${formatINR(
      metrics.effectiveBudget
    )}. Your daily safe limit is ${formatINR(
      metrics.dailySafeToSpend
    )}/day. Ask me "What is my top spend?" or "How can I save money?" for tailored tips!`;
  };

  const handleSendChat = (customPrompt) => {
    const text = (customPrompt ?? chatInput).trim();
    if (!text) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text };
    const botReply = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: generateBotReply(text),
    };

    setChatMessages((prev) => [...prev, userMsg, botReply]);
    if (!customPrompt) setChatInput('');
  };

  // Filtered Transaction Feed
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesCategory =
        activeFilter === 'all' || tx.category === activeFilter;
      const matchesSearch = tx.title
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [transactions, activeFilter, searchQuery]);

  // --- HANDLERS ---
  const handleSaveBudget = () => {
    const parsed = parseFloat(budgetDraft);
    if (!isNaN(parsed) && parsed > 0) {
      setMonthlyBudget(parsed);
      showToast(`Monthly budget updated to ${formatINR(parsed)}`);
    }
    setIsEditingBudget(false);
  };

  const handleAddTransaction = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountInput);
    if (!titleInput.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Please enter a valid title and positive amount.');
      return;
    }

    const newTx = {
      id: `tx-${Date.now()}`,
      title: titleInput.trim(),
      amount: numericAmount,
      category: txType === 'income' ? 'income' : selectedCategory,
      type: txType,
      date: dateInput || new Date().toISOString().split('T')[0],
    };

    setTransactions((prev) => [newTx, ...prev]);
    setTitleInput('');
    setAmountInput('');
    showToast(
      txType === 'income'
        ? `+${formatINR(numericAmount)} added to your budget!`
        : `Logged ${formatINR(numericAmount)} under ${
            CATEGORIES.find((c) => c.id === selectedCategory)?.shortLabel
          }`
    );
    setActiveTab('transactions');
  };

  const handleDeleteTransaction = (id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    showToast('Transaction removed.');
  };

  const handleAddRandomExpense = () => {
    
    const newTx = {
      id: `tx-${Date.now()}`,
      title: sample.title,
      amount: sample.amount,
      category: sample.category,
      type: 'expense',
      date: new Date().toISOString().split('T')[0],
    };
    setTransactions((prev) => [newTx, ...prev]);
    showToast(`Added "${sample.title}" (${formatINR(sample.amount)})`);
  };

  // --- SVG DONUT CHART SEGMENTS ---
  const donutSegments = useMemo(() => {
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let cumulativePercent = 0;

    return metrics.categoryTotals
      .filter((c) => c.spent > 0)
      .map((cat) => {
        const dashLength = (cat.shareOfTotal / 100) * circumference;
        const dashOffset = -((cumulativePercent / 100) * circumference);
        cumulativePercent += cat.shareOfTotal;
        return {
          ...cat,
          radius,
          circumference,
          dashLength,
          dashOffset,
        };
      });
  }, [metrics.categoryTotals]);

  const footerTabs = [
    {
      id: 'transactions',
      label: 'Recent Transactions',
      shortLabel: 'Transactions',
      icon: ListOrdered,
      badge: transactions.length,
    },
    {
      id: 'analysis',
      label: 'Spendings Analysis',
      shortLabel: 'Analysis',
      icon: PieChart,
    },
    {
      id: 'add',
      label: 'Add Transactions',
      shortLabel: 'Add Entry',
      icon: PlusCircle,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-fuchsia-500 selection:text-white flex flex-col relative overflow-x-hidden pb-28">
      <AiChatbotWidget
  transactions={transactions}
  monthlyBudget={monthlyBudget}
  serviceUrl="http://127.0.0.1:8001"
/>

      
      {/* AMBIENT COLORFUL GLOWS */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-40 -right-32 w-96 h-96 bg-fuchsia-500/10 rounded-full blur-[120px]" />
      </div>

      {/* TOP BRAND HEADER */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 px-4 sm:px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-400 via-cyan-400 to-fuchsia-500 p-[2px] shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Wallet className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-lg tracking-tight bg-gradient-to-r from-white via-cyan-200 to-fuchsia-300 bg-clip-text text-transparent">
                  SpendGlow
                </h1>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {footerTabs.find((t) => t.id === activeTab)?.label}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Remaining: {formatINR(Math.max(0, metrics.remainingBudget))} • Safe:{' '}
                {formatINR(metrics.dailySafeToSpend)}/day
              </p>
            </div>
          </div>

          <button
            type="button"
            className="px-3 py-2 rounded-xl bg-gradient-to-r from-orange-500/20 to-rose-500/20 hover:from-orange-500/30 hover:to-rose-500/30 active:scale-95 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1.5 transition-all"
          ><span className="hidden sm:inline">Made with * </span> 
            <span className="sm:hidden">*</span>
          </button>
        </div>
      </header>

      {/* FLOATING TOAST FEEDBACK */}
      {toast && (
        <div className="fixed top-20 right-4 sm:right-6 z-50 max-w-sm bg-slate-900/95 backdrop-blur-md border border-cyan-500/50 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <p className="text-xs sm:text-sm font-semibold">{toast}</p>
        </div>
      )}

      {/* MAIN CONTENT VIEWPORT (SWITCHED BY FOOTER-BAR) */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* ================================================================= */}
        {/* TAB 1: RECENT TRANSACTIONS                                        */}
        {/* ================================================================= */}
        {activeTab === 'transactions' && (
          <section className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black uppercase tracking-wider text-white">
                  Recent Transactions ({filteredTransactions.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Search or filter your entries by category tags
                </p>
              </div>

              <div className="relative sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search merchant..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border shrink-0 transition-all ${
                  activeFilter === 'all'
                    ? 'bg-white text-slate-950 border-white shadow'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                All ({transactions.length})
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setActiveFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border shrink-0 transition-all ${
                    activeFilter === cat.id
                      ? cat.pillActive
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {cat.shortLabel}
                </button>
              ))}
            </div>

            {/* Transactions List */}
            {filteredTransactions.length === 0 ? (
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-300">
                  No matching transactions found
                </p>
                <p className="text-xs text-slate-500">
                  Try clearing your search filter or tap &quot;Add Transactions&quot; in the footer bar.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  const catObj = CATEGORIES.find((c) => c.id === tx.category);
                  const IconComp = isIncome
                    ? ArrowDownRight
                    : catObj?.icon || Receipt;

                  return (
                    <div
                      key={tx.id}
                      className="bg-slate-950/90 hover:bg-slate-950 border border-slate-800/90 hover:border-slate-700 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${
                            isIncome
                              ? 'from-emerald-400 to-teal-500 text-slate-950'
                              : `${catObj?.gradient || 'from-slate-600 to-slate-700'} text-white`
                          } flex items-center justify-center shrink-0 shadow-md`}
                        >
                          <IconComp className="w-5 h-5" />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {tx.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${
                                isIncome
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                  : catObj?.badgeBg
                              }`}
                            >
                              {isIncome ? 'Income' : catObj?.shortLabel}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {tx.date}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-base font-black ${
                            isIncome ? 'text-emerald-400' : 'text-white'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDeleteTransaction(tx.id)}
                          className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-500/40 transition-colors"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* TAB 2: SPENDINGS ANALYSIS (KPIs + CHARTS + CATEGORY CAPS)         */}
        {/* ================================================================= */}
        {activeTab === 'analysis' && (
          <div className="space-y-6">
            {/* KPI Summary Cards */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {/* CARD 1: MONTHLY BUDGET */}
              <div className="relative overflow-hidden rounded-3xl bg-slate-900/90 border border-emerald-500/30 p-5 shadow-xl flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Monthly Budget Pool
                    </span>

                    {isEditingBudget ? (
                      <div className="flex items-center gap-2 mt-2">
                        <input
                          type="number"
                          value={budgetDraft}
                          onChange={(e) => setBudgetDraft(e.target.value)}
                          className="w-36 bg-slate-950 border border-emerald-500 rounded-xl px-3 py-1.5 text-lg font-black text-white outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={handleSaveBudget}
                          className="p-2 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mt-1">
                        <h2 className="text-3xl font-black text-white tracking-tight">
                          {formatINR(metrics.effectiveBudget)}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setBudgetDraft(String(monthlyBudget));
                            setIsEditingBudget(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-emerald-300 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-extrabold">
                    {formatINR(Math.max(0, metrics.remainingBudget))} Left
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800 flex gap-0.5">
                    {metrics.categoryTotals
                      .filter((c) => c.spent > 0)
                      .map((cat) => {
                        const widthPct =
                          metrics.effectiveBudget > 0
                            ? Math.min(
                                100,
                                (cat.spent / metrics.effectiveBudget) * 100
                              )
                            : 0;
                        return (
                          <div
                            key={cat.id}
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: cat.colorHex,
                            }}
                            className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500"
                          />
                        );
                      })}
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Multi-category allocation</span>
                    <span className="font-bold text-emerald-400">
                      {100 - metrics.percentUsed}% Safe
                    </span>
                  </div>
                </div>
              </div>

              {/* CARD 2: TOTAL SPENT */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-pink-600 to-purple-700 p-5 shadow-xl text-white flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-100/90 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-amber-300" />
                      Total Spent This Month
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-black tracking-tight mt-1">
                      {formatINR(metrics.totalSpent)}
                    </h2>
                  </div>

                  <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center">
                    <TrendingDown className="w-6 h-6 text-white" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs">
                  <span className="font-semibold text-rose-100">
                    {transactions.filter((t) => t.type === 'expense').length}{' '}
                    transactions logged
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-950/35 font-extrabold">
                    {metrics.percentUsed}% of Budget Used
                  </span>
                </div>
              </div>

              {/* CARD 3: DAILY SAFE-TO-SPEND */}
              <div className="relative overflow-hidden rounded-3xl bg-slate-900/90 border border-cyan-500/30 p-5 shadow-xl flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      Daily Safe-to-Spend
                    </span>
                    <h2 className="text-3xl font-black text-white tracking-tight mt-1">
                      {formatINR(metrics.dailySafeToSpend)}
                      <span className="text-sm font-semibold text-slate-400">
                        {' '}
                        / day
                      </span>
                    </h2>
                  </div>

                  <div className="px-2.5 py-1 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-extrabold">
                    {metrics.daysLeft}d left
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Pacing Status:</span>
                  {metrics.remainingBudget >= 0 ? (
                    <span className="font-extrabold text-emerald-400">
                      ● On Track &amp; Healthy
                    </span>
                  ) : (
                    <span className="font-extrabold text-rose-400">
                      ● Over Monthly Budget!
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Donut Chart & Category Budget Limit Bars */}
            <section className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-6 shadow-xl">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
                <PieChart className="w-4 h-4 text-fuchsia-400" />
                Category Breakdown
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Interactive SVG Ring Chart */}
                <div className="lg:col-span-5 flex flex-col items-center justify-center gap-5 bg-slate-950/80 border border-slate-800/90 rounded-2xl p-5">
                  <div className="relative w-44 h-44 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                      <circle
                        cx="80"
                        cy="80"
                        r="64"
                        fill="transparent"
                        stroke="#1e293b"
                        strokeWidth="18"
                      />
                      {donutSegments.map((seg) => {
                        const isHovered = hoveredCategory === seg.id;
                        return (
                          <circle
                            key={seg.id}
                            cx="80"
                            cy="80"
                            r={seg.radius}
                            fill="transparent"
                            stroke={seg.colorHex}
                            strokeWidth={isHovered ? '22' : '18'}
                            strokeDasharray={`${seg.dashLength} ${seg.circumference}`}
                            strokeDashoffset={seg.dashOffset}
                            strokeLinecap="round"
                            className="cursor-pointer transition-all duration-300"
                            onMouseEnter={() => setHoveredCategory(seg.id)}
                            onMouseLeave={() => setHoveredCategory(null)}
                          />
                        );
                      })}
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {hoveredCategory
                          ? CATEGORIES.find((c) => c.id === hoveredCategory)
                              ?.shortLabel
                          : 'Total Outflow'}
                      </span>
                      <span className="text-lg font-black text-white mt-0.5">
                        {hoveredCategory
                          ? formatINR(
                              metrics.categoryTotals.find(
                                (c) => c.id === hoveredCategory
                              )?.spent || 0
                            )
                          : formatINR(metrics.totalSpent)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-center gap-2">
                    {metrics.categoryTotals.map((cat) => (
                      <div
                        key={cat.id}
                        className="px-2.5 py-1 rounded-xl text-[11px] font-bold border bg-slate-900 border-slate-800 text-slate-300 flex items-center gap-1.5"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: cat.colorHex }}
                        />
                        <span>{cat.shortLabel}</span>
                        <span className="text-slate-400">
                          {Math.round(cat.shareOfTotal)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Category Budget Limit Progress Bars */}
                <div className="lg:col-span-7 space-y-3">
                  {metrics.categoryTotals.map((cat) => {
                    const IconComponent = cat.icon;
                    const cappedPct = Math.min(100, cat.limitUsage);

                    let barColorClass = 'from-emerald-400 to-teal-400';
                    let statusTextClass = 'text-emerald-400';
                    if (cat.limitUsage >= 90) {
                      barColorClass = 'from-rose-500 to-pink-500';
                      statusTextClass = 'text-rose-400';
                    } else if (cat.limitUsage >= 65) {
                      barColorClass = 'from-amber-400 to-orange-500';
                      statusTextClass = 'text-amber-300';
                    }

                    return (
                      <div
                        key={cat.id}
                        className="bg-slate-950/90 border border-slate-800/90 rounded-2xl p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 font-bold text-white">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-950"
                              style={{ backgroundColor: cat.colorHex }}
                            >
                              <IconComponent className="w-3.5 h-3.5" />
                            </span>
                            <span>{cat.label}</span>
                          </div>
                          <div>
                            <span className="font-extrabold text-white">
                              {formatINR(cat.spent)}
                            </span>
                            <span className="text-slate-500">
                              {' '}
                              / {formatINR(cat.defaultLimit)}
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${barColorClass} rounded-full transition-all duration-500`}
                            style={{ width: `${cappedPct}%` }}
                          />
                        </div>

                        <div className="flex justify-between text-[10px] font-bold">
                          <span className={statusTextClass}>
                            {cat.limitUsage}% of cap used
                          </span>
                          <span className="text-slate-500">
                            {cat.spent <= cat.defaultLimit
                              ? `${formatINR(
                                  cat.defaultLimit - cat.spent
                                )} remaining`
                              : `Exceeded by ${formatINR(
                                  cat.spent - cat.defaultLimit
                                )}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: ADD TRANSACTIONS                                           */}
        {/* ================================================================= */}
        {activeTab === 'add' && (
          <section className="max-w-2xl mx-auto bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-black uppercase tracking-wider text-white">
                  Add Transaction
                </h2>
                <p className="text-xs text-slate-400">
                  Record a new expense or extra income
                </p>
              </div>

              <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex gap-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTxType('expense')}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                    txType === 'expense'
                      ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('income')}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                    txType === 'income'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  + Add Income
                </button>
              </div>
            </div>

            <form onSubmit={handleAddTransaction} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1.5">
                  Merchant / Title
                </label>
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g., Starbucks Coffee, Uber Ride, Zomato..."
                  required
                  className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-2xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1.5">
                    Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-slate-400">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="0"
                      required
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-2xl pl-8 pr-4 py-3 text-sm font-extrabold text-white outline-none"
                    />
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    {[100, 500, 1000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setAmountInput((prev) =>
                            String((parseFloat(prev) || 0) + preset)
                          )
                        }
                        className="flex-1 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] font-bold text-cyan-300 border border-slate-700/70"
                      >
                        +₹{preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1.5">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-2xl pl-10 pr-3 py-3 text-xs font-semibold text-slate-200 outline-none"
                    />
                  </div>
                </div>
              </div>

              {txType === 'expense' && (
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1.5">
                    Category
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => {
                      const IconComponent = cat.icon;
                      const isSelected = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 transition-all ${
                            isSelected
                              ? cat.pillActive
                              : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <IconComponent className="w-3.5 h-3.5" />
                          <span>{cat.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className={`w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 ${
                  txType === 'income'
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 shadow-emerald-500/25'
                    : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white shadow-blue-500/25'
                }`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>{txType === 'income' ? 'Add Income' : 'Add Expense'}</span>
              </button>
            </form>
          </section>
        )}
      </main>


      {/* =================================================================== */}
      {/* BOTTOM FOOTER NAVIGATION BAR                                  */}
      {/* =================================================================== */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800/90 px-3 py-2 shadow-2xl">
        <nav
          aria-label="Primary Footer Navigation"
          className="max-w-3xl mx-auto grid grid-cols-3 gap-2"
        >
          {footerTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-2.5 px-2 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 transition-all active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-fuchsia-500/20 border border-cyan-400/50 text-white shadow-lg shadow-cyan-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    isActive ? 'text-cyan-400' : 'text-slate-400'
                  }`}
                />
                <span className="text-[11px] sm:text-xs font-extrabold tracking-tight text-center">
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      isActive
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </footer>
    </div>
  );
}