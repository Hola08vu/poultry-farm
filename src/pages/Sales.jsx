import React, { useState, useEffect } from 'react'
import { ShoppingCart, Trash2, TrendingUp, Scale, Tag, Calculator } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'

function Sales() {
  const { user } = useAuth()
  const [sales, setSales] = useState([])
  const [breeds, setBreeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    breed_id: '',
    weight_kg: '',
    price_per_kg: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [submitting, setSubmitting] = useState(false)

  // Auto-calculated total revenue
  const totalRevenue = (parseFloat(formData.weight_kg) || 0) * (parseFloat(formData.price_per_kg) || 0)

  useEffect(() => {
    fetchBreeds()
    fetchSales()
  }, [])

  const fetchBreeds = async () => {
    try {
      const { data, error } = await supabase
        .from('breeds')
        .select('id, name')
        .order('name')

      if (error) throw error
      setBreeds(data || [])
      if (data && data.length > 0 && !formData.breed_id) {
        setFormData(prev => ({ ...prev, breed_id: data[0].id }))
      }
    } catch (error) {
      console.error('Error fetching breeds:', error)
    }
  }

  const fetchSales = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          breed:breeds(name)
        `)
        .order('date', { ascending: false })

      if (error) throw error
      setSales(data || [])
    } catch (error) {
      console.error('Error fetching sales:', error)
      showMessage('error', 'Failed to load sales')
    } finally {
      setLoading(false)
    }
  }

  const showMessage = (type, text) => {
    setMessage({ type, text })
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('sales')
        .insert([{
          user_id: user.id,
          breed_id: formData.breed_id,
          weight_kg: parseFloat(formData.weight_kg),
          price_per_kg: parseFloat(formData.price_per_kg),
          total_revenue: totalRevenue,
          date: formData.date,
          notes: formData.notes,
        }])

      if (error) throw error

      showMessage('success', 'Sale recorded successfully')
      setFormData({
        breed_id: breeds[0]?.id || '',
        weight_kg: '',
        price_per_kg: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
      })
      fetchSales()
    } catch (error) {
      console.error('Error adding sale:', error)
      showMessage('error', 'Failed to record sale')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this sale record?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('sales')
        .delete()
        .eq('id', id)

      if (error) throw error
      showMessage('success', 'Sale deleted successfully')
      fetchSales()
    } catch (error) {
      console.error('Error deleting sale:', error)
      showMessage('error', 'Failed to delete sale')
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

  const formatWeight = (weight) => {
    return `${parseFloat(weight).toFixed(2)} kg`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Sales Tracker</h2>
        <p className="text-gray-600 mt-1">Record your poultry sales and track revenue</p>
      </div>

      {/* Success/Error Messages */}
      {message.text && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Sale Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-farm-green-600" />
              Record Sale
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="breed" className="block text-sm font-medium text-gray-700 mb-1">
                  Breed *
                </label>
                <select
                  id="breed"
                  value={formData.breed_id}
                  onChange={(e) => setFormData({ ...formData, breed_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  required
                >
                  <option value="">Select a breed</option>
                  {breeds.map((breed) => (
                    <option key={breed.id} value={breed.id}>{breed.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-1">
                  Weight (kg) *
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
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                  Price per kg *
                </label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <span className="absolute left-10 top-1/2 -translate-y-1/2 text-gray-500">rs</span>
                  <input
                    type="number"
                    id="price"
                    value={formData.price_per_kg}
                    onChange={(e) => setFormData({ ...formData, price_per_kg: e.target.value })}
                    className="w-full pl-14 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              {/* Auto-calculated Total Revenue */}
              <div className="bg-farm-green-50 border border-farm-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Calculator className="h-4 w-4 text-farm-green-600" />
                  <span className="text-sm font-medium text-farm-green-800">Total Revenue (Auto-calculated)</span>
                </div>
                <p className="text-2xl font-bold text-farm-green-700">
                  {formatCurrency(totalRevenue)}
                </p>
                <p className="text-xs text-farm-green-600 mt-1">
                  {formData.weight_kg ? formatWeight(formData.weight_kg) : '0 kg'} × rs{formData.price_per_kg || '0.00'}/kg
                </p>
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
                  placeholder="Optional notes (buyer, batch info, etc.)..."
                  rows={2}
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
                    <TrendingUp className="h-4 w-4" />
                    Record Sale
                  </>
                )}
              </button>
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
                {sales.map((sale) => (
                  <div key={sale.id} className="p-4 sm:p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="bg-green-100 p-3 rounded-lg">
                          <TrendingUp className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">
                            {sale.breed?.name || 'Unknown Breed'}
                          </p>
                          <p className="text-sm text-gray-600">{formatDate(sale.date)}</p>
                          <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Scale className="h-4 w-4" />
                              {formatWeight(sale.weight_kg)}
                            </span>
                            <span>@ {formatCurrency(sale.price_per_kg)}/kg</span>
                          </div>
                          {sale.notes && (
                            <p className="text-sm text-gray-500 mt-2">{sale.notes}</p>
                          )}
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
                          onClick={() => handleDelete(sale.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Sales
