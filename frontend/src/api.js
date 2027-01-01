async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  let payload
  try {
    payload = await response.json()
  } catch (error) {
    throw new Error(`The server returned an unreadable response (${response.status}).`, {
      cause: error,
    })
  }

  if (!response.ok) {
    throw new Error(payload.detail || `The request failed (${response.status}).`)
  }

  return payload
}

function queryString(values) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value)
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

export const api = {
  getSummary: () => request('/api/summary'),

  // Adds the month's total spending, so each top category can show its share.
  getTopSpending: async () => {
    const result = await request('/api/top-spending')
    if (!result.month) return result
    const [year, month] = result.month.split('-').map(Number)
    const lastDay = new Date(year, month, 0).getDate()
    const expenses = await api.getTransactions({
      type: 'expense', date_from: `${result.month}-01`, date_to: `${result.month}-${lastDay}`,
    })
    return { ...result, total: expenses.reduce((sum, expense) => sum + expense.amount, 0) }
  },

  getTransactions: (filters = {}) =>
    request(`/api/transactions${queryString(filters)}`),

  getCategories: (type) =>
    request(`/api/categories${queryString({ type })}`),

  addTransaction: (transaction) =>
    request('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(transaction),
    }),

  getBackups: () => request('/api/backups'),

  createBackup: () =>
    request('/api/backups', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  restoreBackup: (name) =>
    request(`/api/backups/${encodeURIComponent(name)}/restore`, {
      method: 'POST',
      body: JSON.stringify({ confirmed: true }),
    }),
}

export function formatMoney(minorUnits) {
  const formatted = new Intl.NumberFormat('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minorUnits / 100)

  return `GH₵ ${formatted}`
}

export function formatMonth(value) {
  return new Intl.DateTimeFormat('en-GH', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}-01T00:00:00`))
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('en-GH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

export function formatDateTime(value) {
  return new Intl.DateTimeFormat('en-GH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}
