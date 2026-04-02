import React, { useState, useEffect } from 'react'
import { ShoppingCart, Trash2, TrendingUp, Scale, Tag, Calculator, Egg, Package, Check } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { toast } from 'react-toastify'
import ConfirmModal from '../components/ConfirmModal'

function Sales() {
  const { user } = useAuth()
  const [sales, setSales] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(1)
  const [selectedBatch, setSelectedBatch] = useState(null)
  
  const [formData, setFormData] = useState({
    batch_id: '',
    type: 'meat',
    quantity_count: '',
    weight_kg: '',
    price_per_unit: '',
    date: new Date().toISOString().split('T')[0],
  })
  
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null, saleInfo: '' })

  // Auto-calculated total revenue
  const totalRevenue = formData.type === 'meat' && formData.weight_kg
    ? (parseFloat(formData.weight_kg) || 0) * (parseFloat(formData.price_per_unit) || 0)
    : (parseFloat(formData.quantity_count) || 0) * (parseFloat(formData.price_per_unit) || 0)

  useEffect(() => {
    fetchBatches()
    fetchSales()
  }, [])

  const fetchBatches = async () => {
    try {
      const { data, error } = await supabase
        .from('batches')
        .select('*')
        .eq('status', 'active')
        .is('deleted_at', null)
        .order('name')

      if (error) throw error
      setBatches(data || [])
    } catch (error) {
      console.error('Error fetching batches:', error)
    }
  }

  const fetchSales = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          batch:batches(name, type)
        `)
        .order('date', { ascending: false })

      if (error) throw error

      const filteredSales = (data || []).filter(sale => !sale.deleted_at && sale.batch)
      setSales(filteredSales)
    } catch (error) {
      console.error('Error fetching sales:', error)
      toast.error('Failed to load sales')
    } finally {
      setLoading(false)
    }
  }

  const handleBatchSelect = (batch) => {
    setSelectedBatch(batch)
    setFormData(prev => ({
      ...prev,
      batch_id: batch.id,
      type: batch.type === 'meat' ? 'meat' : 'eggs',
      quantity_count: '',
      weight_kg: '',
      price_per_unit: '',
    }))
    setStep(2)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('sales')
        .insert([{
          user_id: user.id,
          batch_id: formData.batch_id,
          type: formData.type,
          quantity_count: parseInt(formData.quantity_count),
          weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : null,
          price_per_unit: parseFloat(formData.price_per_unit),
          total_revenue: totalRevenue,
          date: formData.date,
        }])

      if (error) throw error

      toast.success('Sale recorded successfully')
      
      // Reset form
      setStep(1)
      setSelectedBatch(null)
      setFormData({
        batch_id: '',
        type: 'meat',
        quantity_count: '',
        weight_kg: '',
        price_per_unit: '',
        date: new Date().toISOString().split('T')[0],
      })
      
      fetchSales()
    } catch (error) {
      console.error('Error adding sale:', error)
      toast.error('Failed to record sale')
    } finally {
      setSubmitting(false)
    }
  }

  const openDeleteModal = (id, saleInfo) => {
    setDeleteModal({ isOpen: true, id, saleInfo })
  }

  const handleDelete = async () => {
    const { id, saleInfo } = deleteModal
    setDeleteModal({ isOpen: false, id: null, saleInfo: '' })

    // Immediately remove from UI
    setDeletingId(id)
    setSales(prev => prev.filter(sale => sale.id !== id))

    try {
      const { error } = await supabase
        .from('sales')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)

      if (error) {
        // If error, restore the item to UI
        fetchSales()
        throw error
      }
      
      toast.success(`"${saleInfo}" moved to recycle bin`)
      setDeletingId(null)
    } catch (error) {
      console.error('Error deleting sale:', error)
      toast.error('Failed to delete sale')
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

  const getTypeIcon = (type) => {
    switch (type) {
      case 'meat': return <Scale className="h-5 w-5" />
      case 'eggs': return <Egg className="h-5 w-5" />
      case 'manure': return <Package className="h-5 w-5" />
      default: return <ShoppingCart className="h-5 w-5" />
    }
  }

  const getTypeLabel = (type) => {
    switch (type) {
      case 'meat': return 'Meat'
      case 'eggs': return 'Eggs'
      case 'manure': return 'Manure'
      default: return type
    }
  }

  const getTypeColor = (type) => {
    switch (type) {
      case 'meat': return 'bg-red-100 text-red-600'
      case 'eggs': return 'bg-yellow-100 text-yellow-600'
      case 'manure': return 'bg-green-100 text-green-600'
      default: return 'bg-gray-100 text-gray-600'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Sales Tracker</h2>
        <p className="text-gray-600 mt-1">Record your poultry sales and track revenue</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Sale Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-farm-green-600" />
              Record Sale
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Step 1: Select Batch */}
              {step === 1 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Step 1: Select Batch *
                  </label>
                  {batches.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center text-gray-500">
                      No active batches. Create one first.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {batches.map((batch) => (
                        <button
                          key={batch.id}
                          type="button"
                          onClick={() => handleBatchSelect(batch)}
                          className="w-full text-left p-3 border border-gray-200 rounded-lg hover:border-farm-green-500 hover:bg-farm-green-50 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-gray-900">{batch.name}</p>
                              <p className="text-sm text-gray-500">{batch.initial_count} birds</p>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              batch.type === 'meat' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {batch.type}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Sale Details */}
              {step === 2 && selectedBatch && (
                <>
                  <div className="p-3 bg-farm-green-50 border border-farm-green-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Selected Batch</p>
                        <p className="font-medium text-gray-900">{selectedBatch.name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStep(1)
                          setSelectedBatch(null)
                        }}
                        className="text-sm text-farm-green-600 hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  </div>

                  {/* For Layer Batches - Show Type Selection */}
                  {selectedBatch.type === 'layer' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        What are you selling? *
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {['eggs', 'meat', 'manure'].map((saleType) => (
                          <button
                            key={saleType}
                            type="button"
                            onClick={() => setFormData({ ...formData, type: saleType })}
                            className={`p-3 rounded-lg border-2 transition-colors ${
                              formData.type === saleType
                                ? 'border-farm-green-500 bg-farm-green-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex flex-col items-center gap-1">
                              {saleType === 'eggs' && <Egg className="h-5 w-5 text-yellow-600" />}
                              {saleType === 'meat' && <Scale className="h-5 w-5 text-red-600" />}
                              {saleType === 'manure' && <Package className="h-5 w-5 text-green-600" />}
                              <span className="text-xs capitalize">{saleType}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-1">
                      {formData.type === 'eggs' ? 'Quantity (trays/pieces) *' : 'Number of birds *'}
                    </label>
                    <input
                      type="number"
                      id="quantity"
                      value={formData.quantity_count}
                      onChange={(e) => setFormData({ ...formData, quantity_count: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                      placeholder={formData.type === 'eggs' ? 'e.g., 10 trays' : 'e.g., 50'}
                      min="1"
                      required
                    />
                  </div>

                  {/* Weight only for meat sales */}
                  {formData.type === 'meat' && (
                    <div>
                      <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-1">
                        Total Weight (kg)
                      </label>
                      <div className="relative">
                        <Scale className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="number"
                          id="weight"
                          value={formData.weight_kg}
                          onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                      {formData.type === 'eggs' ? 'Price per tray/piece *' : formData.type === 'meat' ? 'Price per kg *' : 'Price per unit *'}
                    </label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <span className="absolute left-10 top-1/2 -translate-y-1/2 text-gray-500">rs</span>
                      <input
                        type="number"
                        id="price"
                        value={formData.price_per_unit}
                        onChange={(e) => setFormData({ ...formData, price_per_unit: e.target.value })}
                        className="w-full pl-14 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>

                  {/* Auto-calculated Total Revenue */}
                  {totalRevenue > 0 && (
                    <div className="bg-farm-green-50 border border-farm-green-200 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Calculator className="h-4 w-4 text-farm-green-600" />
                        <span className="text-sm font-medium text-farm-green-800">Total Revenue</span>
                      </div>
                      <p className="text-2xl font-bold text-farm-green-700">
                        {formatCurrency(totalRevenue)}
                      </p>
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

                  <button
                    type="submit"
                    disabled={submitting || totalRevenue <= 0}
                    className="w-full bg-farm-green-600 text-white py-2 px-4 rounded-lg hover:bg-farm-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" />
                        Record Sale
                      </>
                    )}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>

        {/* Sales History */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Sales History</h3>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-farm-green-600"></div>
              </div>
            ) : sales.length === 0 ? (
              <div className="p-12 text-center">
                <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No sales recorded</h3>
                <p className="text-gray-600">Start tracking your poultry sales by recording your first transaction</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {sales.map((sale) => {
                  const isDeleting = deletingId === sale.id
                  return (
                    <div 
                      key={sale.id} 
                      className={`p-4 sm:p-6 transition-all duration-300 ${
                        isDeleting ? 'opacity-0 -translate-x-full bg-red-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className={`p-3 rounded-lg ${getTypeColor(sale.type)}`}>
                            {getTypeIcon(sale.type)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">
                                {sale.batch?.name || 'Unknown Batch'}
                              </p>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getTypeColor(sale.type)}`}>
                                {getTypeLabel(sale.type)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600">{formatDate(sale.date)}</p>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                              <span>{sale.quantity_count} units</span>
                              {sale.weight_kg && (
                                <span>• {sale.weight_kg} kg</span>
                              )}
                              <span>• @ {formatCurrency(sale.price_per_unit)}/unit</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-4">
                          <div className="text-right">
                            <p className="text-2xl font-bold text-green-600">
                              {formatCurrency(sale.total_revenue)}
                            </p>
                            <p className="text-xs text-gray-500">Total Revenue</p>
                          </div>
                          <button
                            onClick={() => openDeleteModal(sale.id, `${sale.type} sale - ${sale.batch?.name || 'Unknown'}`)}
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
        onClose={() => setDeleteModal({ isOpen: false, id: null, saleInfo: '' })}
        onConfirm={handleDelete}
        title="Move to Recycle Bin"
        message={`Are you sure you want to move "${deleteModal.saleInfo}" to the recycle bin?\n\nYou can restore it within 30 days.`}
        confirmText="Move to Bin"
        cancelText="Cancel"
        type="warning"
      />
    </div>
  )
}

export default Sales
