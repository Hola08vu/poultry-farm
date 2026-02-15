import React, { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, X, Users } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'

function Breeds() {
  const { user } = useAuth()
  const [breeds, setBreeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBreed, setEditingBreed] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchBreeds()
  }, [])

  const fetchBreeds = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('breeds')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setBreeds(data || [])
    } catch (error) {
      console.error('Error fetching breeds:', error)
      showMessage('error', 'Failed to load breeds')
    } finally {
      setLoading(false)
    }
  }

  const showMessage = (type, text) => {
    setMessage({ type, text })
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  const openModal = (breed = null) => {
    if (breed) {
      setEditingBreed(breed)
      setFormData({
        name: breed.name,
        description: breed.description || '',
      })
    } else {
      setEditingBreed(null)
      setFormData({ name: '', description: '' })
    }
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingBreed(null)
    setFormData({ name: '', description: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    try {
      if (editingBreed) {
        // Update existing breed
        const { error } = await supabase
          .from('breeds')
          .update({
            name: formData.name,
            description: formData.description,
          })
          .eq('id', editingBreed.id)

        if (error) throw error
        showMessage('success', 'Breed updated successfully')
      } else {
        // Create new breed
        const { error } = await supabase
          .from('breeds')
          .insert([{
            user_id: user.id,
            name: formData.name,
            description: formData.description,
          }])

        if (error) throw error
        showMessage('success', 'Breed created successfully')
      }

      closeModal()
      fetchBreeds()
    } catch (error) {
      console.error('Error saving breed:', error)
      showMessage('error', 'Failed to save breed')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this breed? This will also remove it from associated expenses and sales.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('breeds')
        .delete()
        .eq('id', id)

      if (error) throw error
      showMessage('success', 'Breed deleted successfully')
      fetchBreeds()
    } catch (error) {
      console.error('Error deleting breed:', error)
      showMessage('error', 'Failed to delete breed')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Breed Management</h2>
          <p className="text-gray-600 mt-1">Manage your poultry breeds and batches</p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center justify-center gap-2 bg-farm-green-600 text-white px-4 py-2 rounded-lg hover:bg-farm-green-700 transition-colors"
        >
          <Plus className="h-5 w-5" />
          Add Breed
        </button>
      </div>

      {/* Success/Error Messages */}
      {message.text && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {/* Breeds Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-farm-green-600"></div>
        </div>
      ) : breeds.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No breeds yet</h3>
          <p className="text-gray-600 mb-4">Get started by adding your first poultry breed or batch</p>
          <button
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-farm-green-600 text-white px-4 py-2 rounded-lg hover:bg-farm-green-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Add Your First Breed
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {breeds.map((breed) => (
            <div key={breed.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-farm-green-100 p-3 rounded-lg">
                    <Users className="h-6 w-6 text-farm-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{breed.name}</h3>
                    <p className="text-sm text-gray-500">
                      Added {new Date(breed.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openModal(breed)}
                    className="p-2 text-gray-600 hover:text-farm-green-600 hover:bg-farm-green-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(breed.id)}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {breed.description && (
                <p className="mt-4 text-sm text-gray-600 line-clamp-2">{breed.description}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingBreed ? 'Edit Breed' : 'Add New Breed'}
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
                  Breed Name *
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  placeholder="e.g., Rhode Island Red"
                  required
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-farm-green-500 focus:border-transparent"
                  placeholder="Optional description..."
                  rows={3}
                />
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
                  className="flex-1 px-4 py-2 bg-farm-green-600 text-white rounded-lg hover:bg-farm-green-700 transition-colors"
                >
                  {editingBreed ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Breeds
