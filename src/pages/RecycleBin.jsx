import React, { useState, useEffect } from 'react'
import { Trash2, RotateCcw, AlertTriangle, Package, Stethoscope, Zap, MoreHorizontal, ShoppingCart, Scale, Egg, Drumstick, Bird, Wheat } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { toast } from 'react-toastify'
import { useLocation } from 'react-router-dom'
import ConfirmModal from '../components/ConfirmModal'

const EXPENSE_CATEGORIES = [
  { value: 'chicks', label: 'Chicks', icon: Bird, color: 'bg-green-100 text-green-600' },
  { value: 'feed', label: 'Feed', icon: Package, color: 'bg-amber-100 text-amber-600' },
  { value: 'kanika', label: 'Kanika', icon: Wheat, color: 'bg-yellow-100 text-yellow-600' },
  { value: 'bhuss', label: 'Bhuss', icon: Wheat, color: 'bg-orange-100 text-orange-600' },
  { value: 'medicine', label: 'Medicine', icon: Stethoscope, color: 'bg-red-100 text-red-600' },
  { value: 'utilities', label: 'Utilities', icon: Zap, color: 'bg-blue-100 text-blue-600' },
  { value: 'other', label: 'Other', icon: MoreHorizontal, color: 'bg-gray-100 text-gray-600' },
]

function RecycleBin() {
  const { user } = useAuth()
  const location = useLocation()
  const [deletedExpenses, setDeletedExpenses] = useState([])
  const [deletedSales, setDeletedSales] = useState([])
  const [deletedBatches, setDeletedBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('expenses')
  const [processingId, setProcessingId] = useState(null)
  const [processingAction, setProcessingAction] = useState(null)
  const [restoreModal, setRestoreModal] = useState({ isOpen: false, table: null, id: null, itemName: '' })
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, table: null, id: null, itemName: '' })

  useEffect(() => {
    if (user) {
      fetchDeletedItems()
    }
  }, [location.key, user])

  const fetchDeletedItems = async () => {
    if (!user) return
    
    setLoading(true)
    try {
      // Fetch deleted expenses for current user
      const { data: expensesData, error: expensesError } = await supabase
        .from('deleted_expenses')
        .select('*')
        .eq('user_id', user.id)
        .order('deleted_at', { ascending: false })

      if (expensesError) {
        console.error('Expenses fetch error:', expensesError)
        throw expensesError
      }
      setDeletedExpenses(expensesData || [])

      // Fetch deleted sales for current user
      const { data: salesData, error: salesError } = await supabase
        .from('deleted_sales')
        .select('*')
        .eq('user_id', user.id)
        .order('deleted_at', { ascending: false })

      if (salesError) {
        console.error('Sales fetch error:', salesError)
        throw salesError
      }
      setDeletedSales(salesData || [])

      // Fetch deleted batches for current user
      const { data: batchesData, error: batchesError } = await supabase
        .from('deleted_batches')
        .select('*')
        .eq('user_id', user.id)
        .order('deleted_at', { ascending: false })

      if (batchesError) {
        console.error('Batches fetch error:', batchesError)
        throw batchesError
      }
      setDeletedBatches(batchesData || [])
    } catch (error) {
      console.error('Error fetching deleted items:', error)
      toast.error('Failed to load deleted items')
    } finally {
      setLoading(false)
    }
  }

  const openRestoreModal = (table, id, itemName) => {
    setRestoreModal({ isOpen: true, table, id, itemName })
  }

  const handleRestore = async () => {
    const { table, id, itemName } = restoreModal
    setRestoreModal({ isOpen: false, table: null, id: null, itemName: '' })

    // Immediately remove from UI
    setProcessingId(id)
    setProcessingAction('restore')
    
    if (table === 'expenses') {
      setDeletedExpenses(prev => prev.filter(item => item.id !== id))
    } else if (table === 'sales') {
      setDeletedSales(prev => prev.filter(item => item.id !== id))
    } else if (table === 'batches') {
      setDeletedBatches(prev => prev.filter(item => item.id !== id))
    }

    try {
      const { data, error } = await supabase
        .rpc('restore_deleted_item', { 
          table_name: table, 
          item_id: id 
        })

      if (error) {
        // Restore to UI if error
        fetchDeletedItems()
        throw error
      }

      if (data) {
        toast.success(`"${itemName}" restored successfully`)
        fetchDeletedItems()
      } else {
        toast.error('Failed to restore item')
        fetchDeletedItems()
      }
    } catch (error) {
      console.error('Error restoring item:', error)
      toast.error('Failed to restore item')
    } finally {
      setProcessingId(null)
      setProcessingAction(null)
    }
  }

  const openDeleteModal = (table, id, itemName) => {
    setDeleteModal({ isOpen: true, table, id, itemName })
  }

  const handlePermanentDelete = async () => {
    const { table, id, itemName } = deleteModal
    setDeleteModal({ isOpen: false, table: null, id: null, itemName: '' })

    // Immediately remove from UI
    setProcessingId(id)
    setProcessingAction('delete')
    
    if (table === 'expenses') {
      setDeletedExpenses(prev => prev.filter(item => item.id !== id))
    } else if (table === 'sales') {
      setDeletedSales(prev => prev.filter(item => item.id !== id))
    } else if (table === 'batches') {
      setDeletedBatches(prev => prev.filter(item => item.id !== id))
    }

    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)

      if (error) {
        // Restore to UI if error
        fetchDeletedItems()
        throw error
      }

      toast.success(`"${itemName}" permanently deleted`)
      fetchDeletedItems()
    } catch (error) {
      console.error('Error permanently deleting item:', error)
      toast.error('Failed to delete item')
    } finally {
      setProcessingId(null)
      setProcessingAction(null)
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

  const formatDaysRemaining = (days) => {
    if (days <= 0) return 'Can delete now'
    const daysInt = Math.ceil(days)
    return `${daysInt} day${daysInt !== 1 ? 's' : ''} remaining`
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

  const getSaleTypeIcon = (type) => {
    switch (type) {
      case 'meat': return <Scale className="h-5 w-5" />
      case 'eggs': return <Egg className="h-5 w-5" />
      default: return <ShoppingCart className="h-5 w-5" />
    }
  }

  const getSaleTypeColor = (type) => {
    switch (type) {
      case 'meat': return 'bg-red-100 text-red-600'
      case 'eggs': return 'bg-yellow-100 text-yellow-600'
      default: return 'bg-green-100 text-green-600'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="bg-red-100 p-3 rounded-lg">
            <Trash2 className="h-6 w-6 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Recycle Bin</h2>
            <p className="text-gray-600 mt-1">Restore deleted items or permanently delete them after 30 days</p>
          </div>
        </div>
      </div>

      {/* Info Alert */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <p className="font-medium">Recycle Bin:</p>
          <p>Deleted items are stored here for your safety. You can restore them at any time, or permanently delete them immediately if needed. Items older than 30 days will be automatically and permanently deleted.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('expenses')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'expenses'
              ? 'text-farm-green-600 border-b-2 border-farm-green-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Expenses ({deletedExpenses.length})
        </button>
        <button
          onClick={() => setActiveTab('sales')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'sales'
              ? 'text-farm-green-600 border-b-2 border-farm-green-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Sales ({deletedSales.length})
        </button>
        <button
          onClick={() => setActiveTab('batches')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'batches'
              ? 'text-farm-green-600 border-b-2 border-farm-green-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Batches ({deletedBatches.length})
        </button>
      </div>

      {/* Content */}
      {(() => {
        if (loading) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-farm-green-600"></div>
            </div>
          )
        }

        switch (activeTab) {
          case 'expenses':
            return deletedExpenses.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 sm:p-12 text-center">
                <Trash2 className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No deleted expenses</h3>
                <p className="text-sm sm:text-base text-gray-600">Deleted expenses will appear here. You can restore or permanently delete them.</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                {deletedExpenses.map((expense) => {
                  const Icon = getCategoryIcon(expense.category)
                  const isProcessing = processingId === expense.id
                  const animationClass = isProcessing 
                    ? processingAction === 'restore' 
                      ? 'opacity-0 translate-x-full bg-green-50' 
                      : 'opacity-0 -translate-x-full bg-red-50'
                    : ''
                  return (
                    <div key={expense.id} className={`p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-all duration-300 ${isProcessing ? animationClass : 'hover:bg-gray-50'}`}>
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${getCategoryColor(expense.category)} flex-shrink-0`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 text-sm sm:text-base">
                            {expense.item_name}
                            {expense.feed_type && (
                              <span className="text-amber-600 font-semibold ml-1">({expense.feed_type})</span>
                            )}
                            <span className="text-gray-500 font-normal text-xs sm:text-sm"> ({getCategoryLabel(expense.category)})</span>
                          </p>
                          <p className="text-xs sm:text-sm text-gray-600">
                            {expense.batch_name && <span className="font-medium">{expense.batch_name}</span>}
                            <span className="mx-1">•</span>
                            Deleted {formatDate(expense.deleted_at)}
                          </p>
                          {expense.quantity && expense.price_per_unit && (
                            <p className="text-xs text-gray-500 mt-1">
                              {expense.quantity} {expense.unit_type || 'units'} × {formatCurrency(expense.price_per_unit)}/{expense.unit_type || 'unit'}
                            </p>
                          )}
                          <p className={`text-xs mt-1 ${expense.days_remaining > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                            {formatDaysRemaining(expense.days_remaining)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                        <span className="font-semibold text-red-600">
                          -{formatCurrency(expense.amount)}
                        </span>
                        <button
                          onClick={() => openRestoreModal('expenses', expense.id, expense.item_name)}
                          disabled={isProcessing}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Restore"
                        >
                          {isProcessing && processingAction === 'restore' ? (
                            <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                          ) : (
                            <RotateCcw className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => openDeleteModal('expenses', expense.id, expense.item_name)}
                          disabled={isProcessing}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete Permanently"
                        >
                          {isProcessing && processingAction === 'delete' ? (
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
            )

          case 'sales':
            return deletedSales.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 sm:p-12 text-center">
                <Trash2 className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No deleted sales</h3>
                <p className="text-sm sm:text-base text-gray-600">Deleted sales will appear here. You can restore or permanently delete them.</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                {deletedSales.map((sale) => {
                  const isProcessing = processingId === sale.id
                  const animationClass = isProcessing 
                    ? processingAction === 'restore' 
                      ? 'opacity-0 translate-x-full bg-green-50' 
                      : 'opacity-0 -translate-x-full bg-red-50'
                    : ''
                  return (
                    <div key={sale.id} className={`p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-all duration-300 ${isProcessing ? animationClass : 'hover:bg-gray-50'}`}>
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${getSaleTypeColor(sale.type)} flex-shrink-0`}>
                          {getSaleTypeIcon(sale.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                            <p className="font-semibold text-gray-900 text-sm sm:text-base">{sale.batch_name || 'Unknown Batch'}</p>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getSaleTypeColor(sale.type)}`}>
                              {sale.type}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-gray-600">
                            {sale.quantity_count} units
                            {sale.weight_kg && <span> • {sale.weight_kg} kg</span>}
                            <span className="mx-1">•</span>
                            Deleted {formatDate(sale.deleted_at)}
                          </p>
                          <p className={`text-xs mt-1 ${sale.days_remaining > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                            {formatDaysRemaining(sale.days_remaining)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                        <span className="font-semibold text-green-600">
                          +{formatCurrency(sale.total_revenue)}
                        </span>
                        <button
                          onClick={() => openRestoreModal('sales', sale.id, `${sale.type} sale - ${sale.batch_name || 'Unknown'}`)}
                          disabled={isProcessing}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Restore"
                        >
                          {isProcessing && processingAction === 'restore' ? (
                            <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                          ) : (
                            <RotateCcw className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => openDeleteModal('sales', sale.id, `${sale.type} sale - ${sale.batch_name || 'Unknown'}`)}
                          disabled={isProcessing}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete Permanently"
                        >
                          {isProcessing && processingAction === 'delete' ? (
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
            )

          case 'batches':
            return deletedBatches.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 sm:p-12 text-center">
                <Trash2 className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No deleted batches</h3>
                <p className="text-sm sm:text-base text-gray-600">Deleted batches will appear here. You can restore or permanently delete them.</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                {deletedBatches.map((batch) => {
                  const isProcessing = processingId === batch.id
                  const animationClass = isProcessing 
                    ? processingAction === 'restore' 
                      ? 'opacity-0 translate-x-full bg-green-50' 
                      : 'opacity-0 -translate-x-full bg-red-50'
                    : ''
                  return (
                    <div key={batch.id} className={`p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-all duration-300 ${isProcessing ? animationClass : 'hover:bg-gray-50'}`}>
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${batch.type === 'meat' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'} flex-shrink-0`}>
                          {batch.type === 'meat' ? <Drumstick className="h-5 w-5" /> : <Egg className="h-5 w-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 text-sm sm:text-base">{batch.name}</p>
                          <p className="text-xs sm:text-sm text-gray-600">
                            {batch.initial_count} birds • {batch.type}
                            <span className="mx-1">•</span>
                            Deleted {formatDate(batch.deleted_at)}
                          </p>
                          <p className={`text-xs mt-1 ${batch.days_remaining > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                            {formatDaysRemaining(batch.days_remaining)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                        <button
                          onClick={() => openRestoreModal('batches', batch.id, batch.name)}
                          disabled={isProcessing}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Restore"
                        >
                          {isProcessing && processingAction === 'restore' ? (
                            <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                          ) : (
                            <RotateCcw className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => openDeleteModal('batches', batch.id, batch.name)}
                          disabled={isProcessing}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete Permanently"
                        >
                          {isProcessing && processingAction === 'delete' ? (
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
            )

          default:
            return null
        }
      })()}

      {/* Restore Confirmation Modal */}
      <ConfirmModal
        isOpen={restoreModal.isOpen}
        onClose={() => setRestoreModal({ isOpen: false, table: null, id: null, itemName: '' })}
        onConfirm={handleRestore}
        title="Restore Item"
        message={`Are you sure you want to restore "${restoreModal.itemName}"?\n\nIt will be moved back to the main list.`}
        confirmText="Restore"
        cancelText="Cancel"
        type="info"
      />

      {/* Permanent Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, table: null, id: null, itemName: '' })}
        onConfirm={handlePermanentDelete}
        title="⚠️ Permanent Delete"
        message={`This will PERMANENTLY DELETE "${deleteModal.itemName}".\n\nThis action cannot be undone and the item cannot be recovered.\n\nAre you absolutely sure?`}
        confirmText="Delete Permanently"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  )
}

export default RecycleBin
