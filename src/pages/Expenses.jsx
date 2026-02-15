import React, { useState, useEffect } from 'react'
import { DollarSign, Trash2, Filter, Package, Stethoscope, Zap, MoreHorizontal } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'

const EXPENSE_CATEGORIES = [
  { value: 'feed', label: 'Feed', icon: Package, color: 'bg-amber-100 text-amber-600' },
  { value: 'medicine', label: 'Medicine', icon: Stethoscope, color: 'bg-red-100 text-red-600' },
  { value: 'utilities', label: 'Utilities', icon: Zap, color: 'bg-blue-100 text-blue-600' },
  { value: 'other', label: 'Other', icon: MoreHorizontal, color: 'bg-gray-100 text-gray-600' },
]

function Expenses() {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [breeds, setBreeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState('')
  const [formData, setFormData] = useState({
    breed_id: '',
    category: 'feed',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchBreeds()
    fetchExpenses()
  }, [])

  const fetchBreeds = async () => {
    try {
      const { data, error } = await supabase
        .from('breeds')
        .select('id, name')
        .order('name')

      if (error) throw error
      setBreeds(data || [])
    } catch (error) {
      console.error('Error fetching breeds:', error)
    }
  }

  const fetchExpenses = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('expenses')
        .select(`
          *,
          breed:breeds(name)
        `)
        .order('date', { ascending: false })

      if (filterCategory) {
        query = query.eq('category', filterCategory)
      }

      const { data, error } = await query

      if (error) throw error
      setExpenses(data || [])
    } catch (error) {
      console.error('Error fetching expenses:', error)
      showMessage('error', 'Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [filterCategory])

  const showMessage = (type, text) => {
    setMessage({ type, text })
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('expenses')
        .insert([{
          user_id: user.id,
          breed_id: formData.breed_id || null,
          category: formData.category,
          amount: parseFloat(formData.amount),
          date: formData.date,
          notes: formData.notes,
        }])

      if (error) throw error

      showMessage('success', 'Expense added successfully')
      setFormData({
        breed_id: '',
        category: 'feed',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
      })
      fetchExpenses()
    } catch (error) {
      console.error('Error adding expense:', error)
      showMessage('error', 'Failed to add expense')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this expense?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id)

      if (error) throw error
      showMessage('success', 'Expense deleted successfully')
      fetchExpenses()
    } catch (error) {
      console.error('Error deleting expense:', error)
      showMessage('error', 'Failed to delete expense')
    }
  }

  const formatCurrency = (amount) => {
    return `rs ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getCategoryIcon = (categoryValue) => {
    const category = EXPENSE_CATEGORIES.find(c => c.value === categoryValue)
    if (!category) return MoreHorizontal
    return category.icon
  }

  const getCategoryColor = (categoryValue) => {
    const category = EXPENSE_CATEGORIES.find(c => c.value === categoryValue)
    if (!category) return 'bg-gray-100 text-gray-600'
    return category.color
  }

  const getCategoryLabel = (categoryValue) => {
    const category = EXPENSE_CATEGORIES.find(c => c.value === categoryValue)
    if (!category) return categoryValue
    return category.label
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Expense Tracker</h2>
        <p className="text-gray-600 mt-1">Record and manage your farm expenses</p>
      </div>

      {/* Success/Error Messages */}
      {message.text && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Expense Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-farm-green-600" />
              Add Expense
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  required
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="breed" className="block text-sm font-medium text-gray-700 mb-1">
                  Breed (Optional)
                </label>
                <select
                  id="breed"
                  value={formData.breed_id}
                  onChange={(e) => setFormData({ ...formData, breed_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                >
                  <option value="">General Expense</option>
                  {breeds.map((breed) => (
                    <option key={breed.id} value={breed.id}>{breed.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                  Amount *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">rs</span>
                  <input
                    type="number"
                    id="amount"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  id="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  placeholder="Optional notes..."
                  rows={3}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-farm-green-600 text-white py-2 px-4 rounded-lg hover:bg-farm-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Adding...
                  </>
                ) : (
                  <>
                    <DollarSign className="h-4 w-4" />
                    Add Expense
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Expense History */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-lg font-semibold text-gray-900">Expense History</h3>
              
              {/* Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                >
                  <option value="">All Categories</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-farm-green-600"></div>
              </div>
            ) : expenses.length === 0 ? (
              <div className="p-12 text-center">
                <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No expenses recorded</h3>
                <p className="text-gray-600">Start tracking your farm expenses by adding your first entry</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {expenses.map((expense) => {
                  const Icon = getCategoryIcon(expense.category)
                  return (
                    <div key={expense.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${getCategoryColor(expense.category)}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {getCategoryLabel(expense.category)}
                            {expense.breed && (
                              <span className="text-gray-500 font-normal"> • {expense.breed.name}</span>
                            )}
                          </p>
                          <p className="text-sm text-gray-600">{formatDate(expense.date)}</p>
                          {expense.notes && (
                            <p className="text-sm text-gray-500 mt-1">{expense.notes}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-semibold text-red-600">
                          -{formatCurrency(expense.amount)}
                        </span>
                        <button
                          onClick={() => handleDelete(expense.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Expenses
