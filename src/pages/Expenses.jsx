import React, { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import { DollarSign, Trash2, Filter, Package, Stethoscope, Zap, MoreHorizontal, Check, Hash, Type, Calculator } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import ConfirmModal from '../components/ConfirmModal'

const EXPENSE_CATEGORIES = [
  { value: 'feed', label: 'Feed', icon: Package, color: 'bg-amber-100 text-amber-600' },
  { value: 'medicine', label: 'Medicine', icon: Stethoscope, color: 'bg-red-100 text-red-600' },
  { value: 'utilities', label: 'Utilities', icon: Zap, color: 'bg-blue-100 text-blue-600' },
  { value: 'other', label: 'Other', icon: MoreHorizontal, color: 'bg-gray-100 text-gray-600' },
]

const FEED_TYPES = [
  { value: 'G1', label: 'G1',  },
  { value: 'G2', label: 'G2',  },
  { value: 'L3', label: 'L3',  },
  { value: 'custom', label: 'Custom/Other', defaultPrice: '' },
]

function Expenses() {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState('')
  const [formData, setFormData] = useState({
    batch_id: '',
    category: 'feed',
    item_name: '',
    feed_type: 'G1',
    quantity: '',
    price_per_unit: '',
    amount: '',
    unit_type: 'bora',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null, itemName: '' })

  // Auto-calculate total amount
  const calculatedAmount = (parseFloat(formData.quantity) || 0) * (parseFloat(formData.price_per_unit) || 0)

  useEffect(() => {
    fetchBatches()
    fetchExpenses()
  }, [])

  useEffect(() => {
    fetchExpenses()
  }, [filterCategory])

  const fetchBatches = async () => {
    try {
      const { data, error } = await supabase
        .from('batches')
        .select('id, name, type')
        .eq('status', 'active')
        .is('deleted_at', null)
        .order('name')

      if (error) throw error
      setBatches(data || [])
    } catch (error) {
      console.error('Error fetching batches:', error)
    }
  }

  const fetchExpenses = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('expenses')
        .select(`
          *,
          batch:batches(name, type)
        `)
        .order('date', { ascending: false })

      if (filterCategory) {
        query = query.eq('category', filterCategory)
      }

      const { data, error } = await query

      if (error) throw error
      
      const filteredExpenses = (data || []).filter(exp => !exp.deleted_at && exp.batch)
      setExpenses(filteredExpenses)
    } catch (error) {
      console.error('Error fetching expenses:', error)
      toast.error('Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }

  const handleFeedTypeChange = (feedTypeValue) => {
    const feedType = FEED_TYPES.find(f => f.value === feedTypeValue)
    setFormData({
      ...formData,
      feed_type: feedTypeValue,
      price_per_unit: feedType?.defaultPrice?.toString() || ''
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    const finalAmount = formData.category === 'feed' && calculatedAmount > 0
      ? calculatedAmount
      : parseFloat(formData.amount)

    try {
      const { error } = await supabase
        .from('expenses')
        .insert([{
          user_id: user.id,
          batch_id: formData.batch_id || null,
          category: formData.category,
          item_name: formData.item_name,
          feed_type: formData.category === 'feed' ? formData.feed_type : null,
          quantity: formData.quantity ? parseFloat(formData.quantity) : null,
          price_per_unit: formData.price_per_unit ? parseFloat(formData.price_per_unit) : null,
          amount: finalAmount,
          unit_type: formData.category === 'feed' ? formData.unit_type : null,
          date: formData.date,
          notes: formData.notes,
        }])

      if (error) throw error

      toast.success('Expense added successfully')
      setFormData({
        batch_id: '',
        category: 'feed',
        item_name: '',
        feed_type: 'G1',
        quantity: '',
        price_per_unit: '',
        amount: '',
        unit_type: 'bora',
        date: new Date().toISOString().split('T')[0],
        notes: '',
      })
      fetchExpenses()
    } catch (error) {
      console.error('Error adding expense:', error)
      toast.error('Failed to add expense')
    } finally {
      setSubmitting(false)
    }
  }

  const openDeleteModal = (id, itemName) => {
    setDeleteModal({ isOpen: true, id, itemName })
  }

  const handleDelete = async () => {
    const { id, itemName } = deleteModal
    setDeleteModal({ isOpen: false, id: null, itemName: '' })

    // Immediately remove from UI
    setDeletingId(id)
    setExpenses(prev => prev.filter(expense => expense.id !== id))

    try {
      const { error } = await supabase
        .from('expenses')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)

      if (error) {
        // If error, restore the item to UI
        fetchExpenses()
        throw error
      }
      
      toast.success(`"${itemName}" moved to recycle bin`)
      setDeletingId(null)
    } catch (error) {
      console.error('Error deleting expense:', error)
      toast.error('Failed to delete expense')
      setDeletingId(null)
    }
  }

  const formatCurrency = (amount) => {
    return `Rs ${Math.round(amount).toLocaleString('en-IN')}`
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

  const isFeed = formData.category === 'feed'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Expense Tracker</h2>
        <p className="text-gray-600 mt-1">Record and manage your farm expenses by batch</p>
      </div>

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
                <label htmlFor="batch" className="block text-sm font-medium text-gray-700 mb-1">
                  Batch *
                </label>
                <select
                  id="batch"
                  value={formData.batch_id}
                  onChange={(e) => setFormData({ ...formData, batch_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  required
                >
                  <option value="">Select a batch</option>
                  {batches.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name} ({batch.type})
                    </option>
                  ))}
                </select>
                {batches.length === 0 && (
                  <p className="text-sm text-amber-600 mt-1">
                    No active batches. Create one in Batch Management.
                  </p>
                )}
              </div>

              {isFeed && (
                <div>
                  <label htmlFor="feed_type" className="block text-sm font-medium text-gray-700 mb-1">
                    Feed Type *
                  </label>
                  <select
                    id="feed_type"
                    value={formData.feed_type}
                    onChange={(e) => handleFeedTypeChange(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                    required={isFeed}
                  >
                    {FEED_TYPES.map((feed) => (
                      <option key={feed.value} value={feed.value}>
                        {feed.label} {feed.defaultPrice ? `(Rs ${Math.round(feed.defaultPrice).toLocaleString('en-IN')}/${formData.unit_type})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="item_name" className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name *
                </label>
                <div className="relative">
                  <Type className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    id="item_name"
                    value={formData.item_name}
                    onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                    placeholder={isFeed ? "e.g., Feed Purchase" : "e.g., Medicine A"}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity {isFeed && `(in ${formData.unit_type})`} *
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="number"
                      id="quantity"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                      placeholder="0"
                      min="0.01"
                      step="0.01"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="price_per_unit" className="block text-sm font-medium text-gray-700 mb-1">
                    Price per {formData.unit_type || 'unit'} *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">rs</span>
                    <input
                      type="number"
                      id="price_per_unit"
                      value={formData.price_per_unit}
                      onChange={(e) => setFormData({ ...formData, price_per_unit: e.target.value })}
                      className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Auto-calculated Total */}
              {calculatedAmount > 0 && (
                <div className="bg-farm-green-50 border border-farm-green-200 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Calculator className="h-4 w-4 text-farm-green-600" />
                    <span className="text-sm font-medium text-farm-green-800">Calculated Total</span>
                  </div>
                  <p className="text-lg font-bold text-farm-green-700">
                    {formatCurrency(calculatedAmount)}
                  </p>
                  <p className="text-xs text-farm-green-600">
                    {formData.quantity} {formData.unit_type} × Rs {Math.round(parseFloat(formData.price_per_unit || 0)).toLocaleString('en-IN')}/{formData.unit_type}
                  </p>
                </div>
              )}

              {/* Manual amount override for non-feed items */}
              {!isFeed && (
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                    Total Amount *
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
              )}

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
                  rows={2}
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !formData.batch_id || !formData.item_name || !formData.quantity || !formData.price_per_unit}
                className="w-full bg-farm-green-600 text-white py-2 px-4 rounded-lg hover:bg-farm-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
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
                  const isDeleting = deletingId === expense.id
                  return (
                    <div 
                      key={expense.id} 
                      className={`p-4 flex items-center justify-between transition-all duration-300 ${
                        isDeleting ? 'opacity-0 -translate-x-full bg-red-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${getCategoryColor(expense.category)}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {expense.item_name}
                            {expense.feed_type && (
                              <span className="text-amber-600 font-semibold ml-1">({expense.feed_type})</span>
                            )}
                            <span className="text-gray-500 font-normal text-sm"> ({getCategoryLabel(expense.category)})</span>
                          </p>
                          <p className="text-sm text-gray-600">
                            {expense.batch && <span className="font-medium">{expense.batch.name}</span>}
                            <span className="mx-1">•</span>
                            {formatDate(expense.date)}
                          </p>
                          {expense.quantity && expense.price_per_unit && (
                            <p className="text-xs text-gray-500 mt-1">
                              {expense.quantity} {expense.unit_type || 'units'} × {formatCurrency(expense.price_per_unit)}/{expense.unit_type || 'unit'}
                            </p>
                          )}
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
                          onClick={() => openDeleteModal(expense.id, expense.item_name)}
                          disabled={isDeleting}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          {isDeleting ? (
                            <div className="animate-spin h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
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

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null, itemName: '' })}
        onConfirm={handleDelete}
        title="Move to Recycle Bin"
        message={`Are you sure you want to move "${deleteModal.itemName}" to the recycle bin?\n\nYou can restore it within 30 days.`}
        confirmText="Move to Bin"
        cancelText="Cancel"
        type="warning"
      />
    </div>
  )
}

export default Expenses
