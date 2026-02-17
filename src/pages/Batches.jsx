import React, { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import { Plus, Edit2, Trash2, X, Users, Archive, RotateCcw, Check, Egg, Drumstick } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import ConfirmModal from '../components/ConfirmModal'

function Batches() {
  const { user } = useAuth()
  const [batches, setBatches] = useState([])
  const [batchSummaries, setBatchSummaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBatch, setEditingBatch] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    type: 'meat',
    start_date: new Date().toISOString().split('T')[0],
    initial_count: '',
  })
  const [filterStatus, setFilterStatus] = useState('all')
  const [archiveModal, setArchiveModal] = useState({ isOpen: false, id: null, currentStatus: null })
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null })

  useEffect(() => {
    fetchBatches()
    fetchBatchSummaries()
  }, [filterStatus])

  const fetchBatches = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('batches')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus)
      }

      const { data, error } = await query

      if (error) throw error
      setBatches(data || [])
    } catch (error) {
      console.error('Error fetching batches:', error)
      toast.error('Failed to load batches')
    } finally {
      setLoading(false)
    }
  }

  const fetchBatchSummaries = async () => {
    try {
      const { data, error } = await supabase
        .from('batch_summary')
        .select('*')

      if (error) throw error
      setBatchSummaries(data || [])
    } catch (error) {
      console.error('Error fetching batch summaries:', error)
    }
  }

  const getBatchSummary = (batchId) => {
    return batchSummaries.find(summary => summary.batch_id === batchId)
  }

  const openModal = (batch = null) => {
    if (batch) {
      setEditingBatch(batch)
      setFormData({
        name: batch.name,
        type: batch.type,
        start_date: batch.start_date,
        initial_count: batch.initial_count.toString(),
      })
    } else {
      setEditingBatch(null)
      setFormData({
        name: '',
        type: 'meat',
        start_date: new Date().toISOString().split('T')[0],
        initial_count: '',
      })
    }
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingBatch(null)
    setFormData({
      name: '',
      type: 'meat',
      start_date: new Date().toISOString().split('T')[0],
      initial_count: '',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    try {
      if (editingBatch) {
        // Update existing batch
        const { error } = await supabase
          .from('batches')
          .update({
            name: formData.name,
            type: formData.type,
            start_date: formData.start_date,
            initial_count: parseInt(formData.initial_count),
          })
          .eq('id', editingBatch.id)

        if (error) throw error
        toast.success('Batch updated successfully')
      } else {
        // Create new batch
        const { error } = await supabase
          .from('batches')
          .insert([{
            user_id: user.id,
            name: formData.name,
            type: formData.type,
            status: 'active',
            start_date: formData.start_date,
            initial_count: parseInt(formData.initial_count),
          }])

        if (error) throw error
        toast.success('Batch created successfully')
      }

      closeModal()
      fetchBatches()
      fetchBatchSummaries()
    } catch (error) {
      console.error('Error saving batch:', error)
      toast.error('Failed to save batch')
    }
  }

  const openArchiveModal = (id, currentStatus) => {
    setArchiveModal({ isOpen: true, id, currentStatus })
  }

  const handleArchive = async () => {
    const { id, currentStatus } = archiveModal
    const newStatus = currentStatus === 'active' ? 'completed' : 'active'
    const action = currentStatus === 'active' ? 'archive' : 'reactivate'
    
    setArchiveModal({ isOpen: false, id: null, currentStatus: null })

    try {
      const { error } = await supabase
        .from('batches')
        .update({ status: newStatus })
        .eq('id', id)

      if (error) throw error
      toast.success(`Batch ${action}d successfully`)
      fetchBatches()
    } catch (error) {
      console.error(`Error ${action}ing batch:`, error)
      toast.error(`Failed to ${action} batch`)
    }
  }

  const openDeleteModal = (id) => {
    setDeleteModal({ isOpen: true, id })
  }

  const handleDelete = async () => {
    const { id } = deleteModal
    setDeleteModal({ isOpen: false, id: null })

    try {
      const { error } = await supabase
        .from('batches')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)

      if (error) throw error
      toast.success('Batch moved to recycle bin')
      fetchBatches()
      fetchBatchSummaries()
    } catch (error) {
      console.error('Error deleting batch:', error)
      toast.error('Failed to delete batch')
    }
  }

  const formatCurrency = (amount) => {
    if (!amount) return 'Rs 0'
    return `Rs ${Math.round(amount).toLocaleString('en-IN')}`
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Batch Management</h2>
          <p className="text-gray-600 mt-1">Manage your poultry batches and flocks</p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center justify-center gap-2 bg-farm-green-600 text-white px-4 py-2 rounded-lg hover:bg-farm-green-700 transition-colors"
        >
          <Plus className="h-5 w-5" />
          Create Batch
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {['all', 'active', 'completed'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filterStatus === status
                ? 'bg-farm-green-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Batches Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-farm-green-600"></div>
        </div>
      ) : batches.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No batches yet</h3>
          <p className="text-gray-600 mb-4">Get started by adding your first poultry batch</p>
          <button
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-farm-green-600 text-white px-4 py-2 rounded-lg hover:bg-farm-green-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Create Your First Batch
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches.map((batch) => {
            const summary = getBatchSummary(batch.id)
            const isProfitable = (summary?.net_profit || 0) >= 0
            
            return (
              <div key={batch.id} className={`bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-shadow ${
                batch.status === 'completed' ? 'border-gray-200 opacity-75' : 'border-gray-100'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-lg ${
                      batch.type === 'meat' ? 'bg-red-100' : 'bg-yellow-100'
                    }`}>
                      {batch.type === 'meat' ? (
                        <Drumstick className="h-6 w-6 text-red-600" />
                      ) : (
                        <Egg className="h-6 w-6 text-yellow-600" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{batch.name}</h3>
                        {batch.status === 'completed' && (
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                            Archived
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        Started {formatDate(batch.start_date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openArchiveModal(batch.id, batch.status)}
                      className={`p-2 rounded-lg transition-colors ${
                        batch.status === 'active' 
                          ? 'text-gray-600 hover:text-yellow-600 hover:bg-yellow-50' 
                          : 'text-gray-600 hover:text-green-600 hover:bg-green-50'
                      }`}
                      title={batch.status === 'active' ? 'Archive Batch' : 'Reactivate Batch'}
                    >
                      {batch.status === 'active' ? (
                        <Archive className="h-4 w-4" />
                      ) : (
                        <RotateCcw className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => openModal(batch)}
                      className="p-2 text-gray-600 hover:text-farm-green-600 hover:bg-farm-green-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openDeleteModal(batch.id)}
                      className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Batch Stats */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <p className="text-xs text-gray-500">Birds</p>
                      <p className="font-medium text-gray-900">{batch.initial_count}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Type</p>
                      <p className="font-medium capitalize text-gray-900">{batch.type}</p>
                    </div>
                  </div>
                  
                  {summary && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Revenue:</span>
                        <span className="font-medium text-green-600">{formatCurrency(summary.total_sales)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Expenses:</span>
                        <span className="font-medium text-red-600">{formatCurrency(summary.total_expenses)}</span>
                      </div>
                      <div className="flex justify-between text-sm pt-2 border-t border-gray-100">
                        <span className="text-gray-500">Profit:</span>
                        <span className={`font-semibold ${isProfitable ? 'text-green-600' : 'text-red-600'}`}>
                          {isProfitable ? '+' : ''}{formatCurrency(summary.net_profit)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingBatch ? 'Edit Batch' : 'Create New Batch'}
              </h3>
              <button
                onClick={closeModal}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Batch Name *
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  placeholder="e.g., Spring Broilers 2024"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Batch Type *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`cursor-pointer border-2 rounded-lg p-4 transition-colors ${
                    formData.type === 'meat' 
                      ? 'border-red-500 bg-red-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <input
                      type="radio"
                      name="type"
                      value="meat"
                      checked={formData.type === 'meat'}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="sr-only"
                    />
                    <div className="flex flex-col items-center gap-2">
                      <Drumstick className="h-6 w-6 text-red-600" />
                      <span className="font-medium">Meat</span>
                    </div>
                  </label>
                  <label className={`cursor-pointer border-2 rounded-lg p-4 transition-colors ${
                    formData.type === 'layer' 
                      ? 'border-yellow-500 bg-yellow-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <input
                      type="radio"
                      name="type"
                      value="layer"
                      checked={formData.type === 'layer'}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="sr-only"
                    />
                    <div className="flex flex-col items-center gap-2">
                      <Egg className="h-6 w-6 text-yellow-600" />
                      <span className="font-medium">Layer</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    id="start_date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="initial_count" className="block text-sm font-medium text-gray-700 mb-1">
                    Initial Count *
                  </label>
                  <input
                    type="number"
                    id="initial_count"
                    min="1"
                    value={formData.initial_count}
                    onChange={(e) => setFormData({ ...formData, initial_count: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                    placeholder="500"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-farm-green-600 text-white rounded-lg hover:bg-farm-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="h-4 w-4" />
                  {editingBatch ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Archive/Reactivate Confirmation Modal */}
      <ConfirmModal
        isOpen={archiveModal.isOpen}
        onClose={() => setArchiveModal({ isOpen: false, id: null, currentStatus: null })}
        onConfirm={handleArchive}
        title={archiveModal.currentStatus === 'active' ? 'Archive Batch' : 'Reactivate Batch'}
        message={archiveModal.currentStatus === 'active' 
          ? "Are you sure you want to archive this batch?\n\nArchived batches will be hidden from the main list but can be reactivated later."
          : "Are you sure you want to reactivate this batch?\n\nIt will be moved back to the active batches list."}
        confirmText={archiveModal.currentStatus === 'active' ? 'Archive' : 'Reactivate'}
        cancelText="Cancel"
        type="info"
      />

      {/* Delete Batch Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null })}
        onConfirm={handleDelete}
        title="Move Batch to Recycle Bin"
        message="Are you sure you want to move this batch to the recycle bin?\n\nYou can restore it within 30 days. All associated expenses and sales will also be moved to the recycle bin."
        confirmText="Move to Bin"
        cancelText="Cancel"
        type="warning"
      />
    </div>
  )
}

export default Batches
