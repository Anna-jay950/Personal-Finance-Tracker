import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive, ArrowDownLeft, ArrowUpRight, BookOpen, CalendarDays, Check,
  ChevronRight, CircleAlert, FileClock, FilterX, Plus, RotateCcw, Search,
  ShieldCheck, X,
} from 'lucide-react'
import { api, formatDate, formatDateTime, formatMoney, formatMonth } from './api'

const navigation = [
  { id: 'overview', label: 'Overview', icon: BookOpen },
  { id: 'transactions', label: 'Transactions', icon: ArrowDownLeft },
  { id: 'backups', label: 'Data & backups', icon: Archive },
]
const emptyFilters = { search: '', type: '', category: '', date_from: '', date_to: '' }

function App() {
  const [activeView, setActiveView] = useState('overview')
  const [summary, setSummary] = useState({ income: 0, expenses: 0, balance: 0 })
  const [topSpending, setTopSpending] = useState(null)
  const [topSpendingLoading, setTopSpendingLoading] = useState(true)
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState({ income: [], expense: [] })
  const [backups, setBackups] = useState([])
  const [filters, setFilters] = useState(emptyFilters)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [transactionsLoading, setTransactionsLoading] = useState(true)
  const [backupsLoading, setBackupsLoading] = useState(false)
  const [pageError, setPageError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [backupBusy, setBackupBusy] = useState(false)
  const [restoringName, setRestoringName] = useState('')

  const loadSummary = useCallback(async () => {
    try { setSummary(await api.getSummary()) }
    catch (error) { setPageError(error.message) }
    finally { setSummaryLoading(false) }
  }, [])

  const loadTopSpending = useCallback(async () => {
    try { setTopSpending(await api.getTopSpending()) }
    catch (error) {
      setTopSpending(null)
      setPageError(error.message)
    }
    finally { setTopSpendingLoading(false) }
  }, [])

  const loadCategories = useCallback(async () => {
    try {
      const [income, expense] = await Promise.all([
        api.getCategories('income'), api.getCategories('expense'),
      ])
      setCategories({ income, expense })
    } catch (error) { setPageError(error.message) }
  }, [])

  const loadTransactions = useCallback(async (query = {}) => {
    setTransactionsLoading(true)
    try {
      setTransactions(await api.getTransactions(query))
      setPageError('')
    } catch (error) { setPageError(error.message) }
    finally { setTransactionsLoading(false) }
  }, [])

  const loadBackups = useCallback(async () => {
    try {
      setBackups(await api.getBackups())
      setPageError('')
    } catch (error) { setPageError(error.message) }
    finally { setBackupsLoading(false) }
  }, [])

  useEffect(() => {
    let active = true
    api.getSummary()
      .then((result) => { if (active) setSummary(result) })
      .catch((error) => { if (active) setPageError(error.message) })
      .finally(() => { if (active) setSummaryLoading(false) })

    api.getTopSpending()
      .then((result) => { if (active) setTopSpending(result) })
      .catch((error) => { if (active) setPageError(error.message) })
      .finally(() => { if (active) setTopSpendingLoading(false) })

    Promise.all([api.getCategories('income'), api.getCategories('expense')])
      .then(([income, expense]) => { if (active) setCategories({ income, expense }) })
      .catch((error) => { if (active) setPageError(error.message) })

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (activeView === 'backups') {
      let active = true
      const timer = window.setTimeout(async () => {
        try {
          setBackups(await api.getBackups())
          setPageError('')
        } catch (error) {
          if (active) setPageError(error.message)
        } finally {
          if (active) setBackupsLoading(false)
        }
      }, 0)
      return () => { active = false; window.clearTimeout(timer) }
    }
    let active = true
    const query = activeView === 'transactions' ? filters : {}
    const timer = window.setTimeout(async () => {
      try {
        const result = await api.getTransactions(query)
        if (active) { setTransactions(result); setPageError('') }
      } catch (error) {
        if (active) setPageError(error.message)
      } finally {
        if (active) setTransactionsLoading(false)
      }
    }, activeView === 'transactions' && filters.search ? 180 : 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [activeView, filters])

  const allCategories = useMemo(
    () => [...new Set([...categories.income, ...categories.expense])].sort(),
    [categories],
  )

  const refreshCurrentData = async () => {
    await Promise.all([
      loadSummary(), loadTopSpending(), loadCategories(), loadBackups(),
      loadTransactions(activeView === 'transactions' ? filters : {}),
    ])
  }

  const handleAddTransaction = async (values) => {
    setActionError('')
    setNotice('')
    try {
      const result = await api.addTransaction(values)
      setFormOpen(false)
      setNotice(result.backup_warning || `${values.type === 'income' ? 'Income' : 'Expense'} recorded.`)
      await refreshCurrentData()
      return true
    } catch (error) {
      setActionError(error.message)
      return false
    }
  }

  const handleCreateBackup = async () => {
    setBackupsLoading(true)
    setBackupBusy(true); setActionError(''); setNotice('')
    try {
      const result = await api.createBackup()
      setNotice(`Backup created: ${result.name}`)
      await loadBackups()
    } catch (error) { setActionError(error.message) }
    finally { setBackupBusy(false) }
  }

  const handleRestoreBackup = async (backup) => {
    setRestoringName(backup.name); setActionError(''); setNotice('')
    try {
      const result = await api.restoreBackup(backup.name)
      setNotice(`Restored ${result.restored_count} transactions. A safety backup was created when current data was available.`)
      setBackupsLoading(true)
      await refreshCurrentData()
    } catch (error) { setActionError(error.message) }
    finally { setRestoringName('') }
  }

  const changeView = (view) => {
    setActiveView(view)
    if (view === 'backups') setBackupsLoading(true)
    else setTransactionsLoading(true)
    setPageError(''); setActionError(''); setNotice('')
  }
  const pageTitle = activeView === 'overview' ? 'Your ledger'
    : activeView === 'transactions' ? 'Transactions' : 'Data & backups'
  const pageDescription = activeView === 'overview'
    ? 'Income and expenses, kept in one clear account.'
    : activeView === 'transactions' ? 'Find and review every recorded entry.'
      : 'Create a copy of your data or restore an earlier ledger.'

  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden min-h-screen flex-col border-r border-rule bg-paper-deep px-5 py-7 lg:flex">
        <Brand />
        <nav aria-label="Main navigation">
          <Navigation activeView={activeView} onChange={changeView} />
        </nav>
        <div className="mt-auto border-t border-rule pt-5">
          <div className="flex items-center gap-2 text-sm font-medium text-spruce">
            <ShieldCheck size={17} aria-hidden="true" /><span>Stored on this device</span>
          </div>
          <p className="mt-2 pl-6 text-xs leading-5 text-ink-muted">
            Your ledger stays in the local project data file.
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-rule bg-paper-deep px-4 py-3 lg:hidden">
          <Brand compact />
          <span className="text-xs font-semibold tracking-wide text-spruce">GH₵ · GHS</span>
        </header>
        <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto border-b border-rule bg-paper-deep px-3 py-2 lg:hidden">
          <Navigation activeView={activeView} onChange={changeView} compact />
        </nav>

        <main className="mx-auto w-full max-w-[960px] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
          <header className="mb-8 flex flex-col gap-5 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.035em] text-spruce sm:text-4xl">{pageTitle}</h1>
              <p className="mt-2 max-w-[65ch] text-sm leading-6 text-ink-muted sm:text-base">{pageDescription}</p>
            </div>
            {activeView === 'backups' ? (
              <button type="button" className="button button-primary" onClick={handleCreateBackup} disabled={backupBusy}>
                {backupBusy ? <span className="button-spinner" aria-hidden="true" /> : <Archive size={17} aria-hidden="true" />}
                Create backup
              </button>
            ) : (
              <button type="button" className="button button-primary" onClick={() => { setActionError(''); setFormOpen(true) }}>
                <Plus size={18} aria-hidden="true" />Add transaction
              </button>
            )}
          </header>

          {pageError && <div className="notice notice-error mb-6" role="alert">
            <CircleAlert size={18} aria-hidden="true" /><p>{pageError}</p>
            <button type="button" className="notice-action" onClick={() => {
              if (activeView === 'backups') loadBackups()
              else loadTransactions(activeView === 'transactions' ? filters : {})
              loadSummary()
              loadTopSpending()
            }}>Try again</button>
          </div>}
          {notice && <div className="notice notice-success mb-6" role="status">
            <Check size={18} aria-hidden="true" /><p>{notice}</p>
            <button type="button" className="icon-button ml-auto" aria-label="Dismiss message" onClick={() => setNotice('')}><X size={17} aria-hidden="true" /></button>
          </div>}
          {actionError && !formOpen && activeView !== 'backups' && <div className="notice notice-error mb-6" role="alert">
            <CircleAlert size={18} aria-hidden="true" /><p>{actionError}</p>
            <button type="button" className="icon-button ml-auto" aria-label="Dismiss message" onClick={() => setActionError('')}><X size={17} aria-hidden="true" /></button>
          </div>}

          {activeView === 'overview' && <Overview
            summary={summary} summaryLoading={summaryLoading}
            topSpending={topSpending} topSpendingLoading={topSpendingLoading}
            transactions={transactions.slice(0, 7)} transactionsLoading={transactionsLoading}
            onViewAll={() => changeView('transactions')} onAdd={() => setFormOpen(true)}
          />}
          {activeView === 'transactions' && <TransactionPage
            transactions={transactions} loading={transactionsLoading} filters={filters}
            categories={allCategories}
            onFilterChange={(name, value) => {
              setTransactionsLoading(true)
              setFilters((current) => ({ ...current, [name]: value }))
            }}
            onClearFilters={() => {
              setTransactionsLoading(true)
              setFilters(emptyFilters)
            }} onAdd={() => setFormOpen(true)}
          />}
          {activeView === 'backups' && <BackupPage
            backups={backups} loading={backupsLoading} actionError={actionError}
            restoringName={restoringName} onRestore={handleRestoreBackup}
            onDismissError={() => setActionError('')}
          />}
        </main>
      </div>

      <TransactionDialog
        open={formOpen} categories={categories} error={actionError}
        onClose={() => { setFormOpen(false); setActionError('') }}
        onSubmit={handleAddTransaction}
      />
    </div>
  )
}

function Brand({ compact = false }) {
  return <div className={`flex items-center gap-3 ${compact ? '' : 'mb-10 px-2'}`}>
    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-spruce text-paper">
      <BookOpen size={20} strokeWidth={1.8} aria-hidden="true" />
    </div>
    <div>
      <p className="text-sm font-bold leading-tight tracking-[-0.02em] text-spruce">Personal Finance</p>
      <p className="mt-1 text-xs leading-tight text-ink-muted">A local ledger</p>
    </div>
  </div>
}

function Navigation({ activeView, onChange, compact = false }) {
  return <div className={compact ? 'flex min-w-max gap-1' : 'flex flex-col gap-1'}>
    {navigation.map(({ id, label, icon: Icon }) => <button
      key={id} type="button" aria-current={activeView === id ? 'page' : undefined}
      className={`nav-item ${compact ? 'nav-item-compact' : ''} ${activeView === id ? 'nav-item-active' : ''}`}
      onClick={() => onChange(id)}
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
      {activeView === id && !compact && <ChevronRight className="ml-auto" size={16} aria-hidden="true" />}
    </button>)}
  </div>
}

function Overview({ summary, summaryLoading, topSpending, topSpendingLoading, transactions, transactionsLoading, onViewAll, onAdd }) {
  return <div className="space-y-8">
    <section aria-label="All-time totals" className="ledger-totals" aria-busy={summaryLoading}>
      <div className="ledger-total-row ledger-total-primary">
        <span>Available balance</span><strong>{summaryLoading ? '—' : formatMoney(summary.balance)}</strong>
      </div>
      <div className="ledger-total-row">
        <span>Income recorded</span><strong className="text-income">{summaryLoading ? '—' : formatMoney(summary.income)}</strong>
      </div>
      <div className="ledger-total-row">
        <span>Expenses recorded</span><strong className="text-expense">{summaryLoading ? '—' : formatMoney(summary.expenses)}</strong>
      </div>
    </section>
    <TopSpending result={topSpending} loading={topSpendingLoading} />
    <section aria-labelledby="recent-heading">
      <div className="section-heading">
        <div><h2 id="recent-heading">Recent entries</h2><p>Your most recent entries by date.</p></div>
        <button type="button" className="button button-quiet" onClick={onViewAll}>View all<ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <TransactionTable transactions={transactions} loading={transactionsLoading} onAdd={onAdd} stackOnPhone />
    </section>
  </div>
}

function TopSpending({ result, loading }) {
  let message = ''
  if (loading) message = 'Loading…'
  else if (!result) message = 'Your top category is unavailable right now.'
  else if (!result.month) message = 'No expenses yet. Add one and your top category will show up here.'

  return <section aria-labelledby="top-spending-heading" aria-busy={loading}>
    <div className="section-heading">
      <div>
        <h2 id="top-spending-heading">Top spending category</h2>
        <p>{message || `Expenses in ${formatMonth(result.month)}, the latest month with spending.`}</p>
      </div>
    </div>
    {!message && <div className="ledger-totals">
      {result.categories.map((category) => <div className="ledger-total-row" key={category.name}>
        <span>{category.name}<span className="text-ink-muted"> · {Math.round(category.amount / result.total * 100)}% of {formatMonth(result.month).split(' ')[0]}&apos;s spending</span></span>
        <strong className="whitespace-nowrap text-expense">{formatMoney(category.amount)}</strong>
      </div>)}
    </div>}
  </section>
}

function TransactionPage({ transactions, loading, filters, categories, onFilterChange, onClearFilters, onAdd }) {
  const activeFilters = Object.values(filters).some(Boolean)
  return <section aria-labelledby="entries-heading">
    <div className="section-heading">
      <div><h2 id="entries-heading">All entries</h2><p>{loading ? 'Updating the ledger…' : `${transactions.length} entries shown`}</p></div>
    </div>
    <div className="filter-sheet">
      <label className="search-field">
        <Search size={17} aria-hidden="true" /><span className="sr-only">Search description or category</span>
        <input type="search" value={filters.search} onChange={(event) => onFilterChange('search', event.target.value)} placeholder="Search description or category" />
      </label>
      <label className="filter-control"><span>Type</span>
        <select value={filters.type} onChange={(event) => onFilterChange('type', event.target.value)}>
          <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
        </select>
      </label>
      <label className="filter-control"><span>Category</span>
        <select value={filters.category} onChange={(event) => onFilterChange('category', event.target.value)}>
          <option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>
      <label className="filter-control"><span>From</span>
        <input type="date" value={filters.date_from} onChange={(event) => onFilterChange('date_from', event.target.value)} />
      </label>
      <label className="filter-control"><span>To</span>
        <input type="date" value={filters.date_to} onChange={(event) => onFilterChange('date_to', event.target.value)} />
      </label>
      {activeFilters && <button type="button" className="button button-quiet filter-clear" onClick={onClearFilters}><FilterX size={16} aria-hidden="true" />Clear</button>}
    </div>
    <TransactionTable transactions={transactions} loading={loading} onAdd={onAdd} />
  </section>
}

function TransactionKind({ type }) {
  return <span className={`transaction-kind ${type === 'income' ? 'transaction-kind-income' : 'transaction-kind-expense'}`}>
    {type === 'income' ? <ArrowDownLeft size={14} aria-hidden="true" /> : <ArrowUpRight size={14} aria-hidden="true" />}
    {type === 'income' ? 'Income' : 'Expense'}
  </span>
}

function TransactionTable({ transactions, loading, onAdd, stackOnPhone = false }) {
  if (loading) return <div className="table-frame" aria-label="Loading transactions" aria-busy="true">
    <div className="hidden grid-cols-[1fr_2fr_1.2fr_1fr_1fr] border-b border-rule px-5 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted sm:grid">
      <span>Date</span><span>Description</span><span>Category</span><span>Type</span><span className="text-right">Amount</span>
    </div>
    <div className="space-y-4 p-5">{[0, 1, 2, 3].map((row) => <div className="table-skeleton" key={row} />)}</div>
  </div>

  if (transactions.length === 0) return <div className="empty-ledger">
    <div className="empty-ledger-mark"><BookOpen size={21} strokeWidth={1.7} aria-hidden="true" /></div>
    <h3>No entries match this view</h3>
    <p>{onAdd ? 'Add your first transaction, or adjust the filters to find another entry.' : 'Try a different search or clear the current filters.'}</p>
    {onAdd && <button type="button" className="button button-secondary" onClick={onAdd}><Plus size={17} aria-hidden="true" />Add transaction</button>}
  </div>

  return <div className="table-frame">
    {stackOnPhone && <div className="md:hidden">{[...new Set(transactions.map((transaction) => transaction.date))].map((date) => <div key={date}>
      <h3 className="ledger-date">{formatDate(date)}</h3>
      <ul>{transactions.filter((transaction) => transaction.date === date).map((transaction) => <li key={transaction.id} className="ledger-entry">
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 break-words font-semibold">{transaction.description}</span>
          <span className={`whitespace-nowrap font-semibold tabular-nums ${transaction.type === 'income' ? 'text-income' : 'text-ink'}`}>{formatMoney(transaction.amount)}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[.8rem] text-ink-muted">
          <span className="min-w-0 break-words">{transaction.category}</span><span aria-hidden="true">·</span>
          <TransactionKind type={transaction.type} />
        </div>
      </li>)}</ul>
    </div>)}</div>}
    <div className={`overflow-x-auto ${stackOnPhone ? 'max-md:hidden' : ''}`}>
    <table className="ledger-table">
      <thead><tr><th scope="col">Date</th><th scope="col">Description</th><th scope="col">Category</th><th scope="col">Type</th><th scope="col" className="text-right">Amount</th></tr></thead>
      <tbody>{transactions.map((transaction) => <tr key={transaction.id}>
        <td className="whitespace-nowrap text-ink-muted">{formatDate(transaction.date)}</td>
        <td className="max-w-[320px]"><span className="block truncate font-semibold text-ink">{transaction.description}</span></td>
        <td><span className="category-label">{transaction.category}</span></td>
        <td><TransactionKind type={transaction.type} /></td>
        <td className={`whitespace-nowrap text-right font-semibold tabular-nums ${transaction.type === 'income' ? 'text-income' : 'text-ink'}`}>{formatMoney(transaction.amount)}</td>
      </tr>)}</tbody>
    </table>
  </div></div>
}

function TransactionDialog({ open, categories, error, onClose, onSubmit }) {
  const dialogRef = useRef(null)
  const [type, setType] = useState('expense')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setSaving(true)
    try {
      const succeeded = await onSubmit({ type, description: formData.get('description'), amount: formData.get('amount'), category: formData.get('category'), date: formData.get('date') })
      if (succeeded) { form.reset(); setType('expense') }
    } finally { setSaving(false) }
  }

  return <dialog
    ref={dialogRef} className="app-dialog" aria-labelledby="transaction-dialog-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
  >
    <div className="dialog-content">
      <div className="flex items-start justify-between gap-5">
        <div><h2 id="transaction-dialog-title">Add a transaction</h2><p>Enter the details as they should appear in your ledger.</p></div>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} aria-hidden="true" /></button>
      </div>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <fieldset><legend className="field-label mb-2">Transaction type</legend>
          <div className="grid grid-cols-2 gap-2">{['expense', 'income'].map((value) => <button
            key={value} type="button" className={`type-choice ${type === value ? 'type-choice-active' : ''}`}
            aria-pressed={type === value} onClick={() => setType(value)}
          >
            {value === 'expense' ? <ArrowUpRight size={17} aria-hidden="true" /> : <ArrowDownLeft size={17} aria-hidden="true" />}
            {value === 'expense' ? 'Expense' : 'Income'}
          </button>)}</div>
        </fieldset>
        <label className="form-field"><span>Description</span>
          <input name="description" type="text" autoComplete="off" placeholder="What was this for?" required maxLength={120} />
        </label>
        <label className="form-field"><span>Amount</span>
          <div className="amount-input"><span aria-hidden="true">GH₵</span>
            <input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" required />
          </div>
        </label>
        <label className="form-field"><span>Category</span>
          <input name="category" type="text" list="transaction-category-options" autoComplete="off" placeholder="Choose or enter a category" required maxLength={60} />
          <datalist id="transaction-category-options">{(categories[type] || []).map((category) => <option key={category} value={category} />)}</datalist>
        </label>
        <label className="form-field"><span>Date (optional)</span>
          <input name="date" type="date" aria-describedby="transaction-date-hint" />
        </label>
        <p id="transaction-date-hint" className="flex items-center gap-2 text-xs text-ink-muted"><CalendarDays size={15} aria-hidden="true" />Leave blank to use today&apos;s date.</p>
        {error && <p className="notice notice-error" role="alert"><CircleAlert size={17} aria-hidden="true" />{error}</p>}
        <div className="flex flex-col-reverse gap-2 border-t border-rule pt-4 sm:flex-row sm:justify-end">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? <span className="button-spinner" aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}Record transaction
          </button>
        </div>
      </form>
    </div>
  </dialog>
}

function BackupPage({ backups, loading, actionError, restoringName, onRestore, onDismissError }) {
  const [selectedBackup, setSelectedBackup] = useState(null)
  return <section aria-labelledby="backup-heading">
    {actionError && <div className="notice notice-error mb-5" role="alert">
      <CircleAlert size={18} aria-hidden="true" /><p>{actionError}</p>
      <button type="button" className="icon-button ml-auto" aria-label="Dismiss message" onClick={onDismissError}><X size={17} aria-hidden="true" /></button>
    </div>}
    <div className="backup-intro">
      <div className="backup-intro-mark"><Archive size={21} strokeWidth={1.8} aria-hidden="true" /></div>
      <div><h2 id="backup-heading">Your backup history</h2><p>Backups are saved beside your local transaction file. Restoring one replaces the current ledger after validation.</p></div>
    </div>
    {loading ? <div className="table-frame mt-6" aria-label="Loading backups" aria-busy="true">
      <div className="space-y-4 p-5">{[0, 1, 2].map((row) => <div className="table-skeleton" key={row} />)}</div>
    </div> : backups.length === 0 ? <div className="empty-ledger mt-6">
      <div className="empty-ledger-mark"><FileClock size={21} strokeWidth={1.7} aria-hidden="true" /></div>
      <h3>No backups yet</h3><p>Create a copy of your current transaction file to see it here.</p>
    </div> : <div className="table-frame mt-6"><div className="overflow-x-auto">
      <table className="ledger-table backup-table">
        <thead><tr><th scope="col">Backup</th><th scope="col">Created</th><th scope="col">Kind</th><th scope="col" className="text-right">Action</th></tr></thead>
        <tbody>{backups.map((backup) => <tr key={backup.name}>
          <td><span className="block max-w-[280px] truncate font-semibold text-ink">{backup.name}</span></td>
          <td className="whitespace-nowrap text-ink-muted">{formatDateTime(backup.created_at)}</td>
          <td><span className={`backup-kind backup-kind-${backup.type}`}>{backup.type}</span></td>
          <td className="text-right"><button type="button" className="button button-quiet button-small" onClick={() => setSelectedBackup(backup)}><RotateCcw size={15} aria-hidden="true" />Restore</button></td>
        </tr>)}</tbody>
      </table>
    </div></div>}
    <RestoreDialog
      backup={selectedBackup} restoring={restoringName === selectedBackup?.name}
      onCancel={() => setSelectedBackup(null)}
      onConfirm={async () => {
        if (!selectedBackup) return
        await onRestore(selectedBackup)
        setSelectedBackup(null)
      }}
    />
  </section>
}

function RestoreDialog({ backup, restoring, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (backup && !dialog.open) dialog.showModal()
    if (!backup && dialog.open) dialog.close()
  }, [backup])

  return <dialog ref={dialogRef} className="app-dialog app-dialog-narrow" aria-labelledby="restore-dialog-title"
    onCancel={(event) => { event.preventDefault(); onCancel() }}
  >
    <div className="dialog-content">
      <div className="flex items-start gap-3">
        <div className="warning-mark"><RotateCcw size={19} aria-hidden="true" /></div>
        <div><h2 id="restore-dialog-title">Restore this backup?</h2>
          <p className="mt-2">The current transaction file will be replaced by this validated backup. A safety copy of the current data will be made first.</p>
        </div>
      </div>
      {backup && <p className="restore-file mt-5"><span>Selected file</span><strong>{backup.name}</strong></p>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="button button-quiet" onClick={onCancel}>Keep current data</button>
        <button type="button" className="button button-danger" onClick={onConfirm} disabled={restoring || !backup}>
          {restoring ? <span className="button-spinner" aria-hidden="true" /> : <RotateCcw size={16} aria-hidden="true" />}Restore backup
        </button>
      </div>
    </div>
  </dialog>
}

export default App
