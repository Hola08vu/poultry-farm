import React, { useState, useEffect } from 'react'
import { Users, TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight, Egg, Drumstick } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    activeMeatBatches: 0,
    activeLayerBatches: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
  })
  const [batchSummaries, setBatchSummaries] = useState([])
  const [recentActivity, setRecentActivity] = useState([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      // Fetch batch summaries
      const { data: summariesData } = await supabase
        .from('batch_summary')
        .select('*')

      setBatchSummaries(summariesData || [])

      // Calculate stats from summaries
      const activeMeatBatches = summariesData?.filter(s => s.type === 'meat' && s.status === 'active').length || 0
      const activeLayerBatches = summariesData?.filter(s => s.type === 'layer' && s.status === 'active').length || 0
      const totalRevenue = summariesData?.reduce((sum, s) => sum + Number(s.total_sales), 0) || 0
      const totalExpenses = summariesData?.reduce((sum, s) => sum + Number(s.total_expenses), 0) || 0

      setStats({
        activeMeatBatches,
        activeLayerBatches,
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
      })

      // Fetch recent activity
      await fetchRecentActivity()
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchRecentActivity = async () => {
    try {
      // Fetch recent sales
      const { data: recentSales } = await supabase
        .from('sales')
        .select(`
          id,
          total_revenue,
          date,
          type,
          batch:batches(name)
        `)
        .order('created_at', { ascending: false })
        .limit(3)

      // Fetch recent expenses
      const { data: recentExpenses } = await supabase
        .from('expenses')
        .select(`
          id,
          amount,
          category,
          date,
          batch:batches(name)
        `)
        .order('created_at', { ascending: false })
        .limit(3)

      // Combine and sort by date
      const sales = (recentSales || [])
        .filter(sale => !sale.deleted_at && sale.batch)
        .map(sale => ({
          ...sale,
          type: 'sale',
          displayAmount: sale.total_revenue,
          displayName: `${sale.type.charAt(0).toUpperCase() + sale.type.slice(1)} Sale - ${sale.batch?.name || 'Unknown Batch'}`,
        }))

      const expenses = (recentExpenses || [])
        .filter(exp => !exp.deleted_at && exp.batch)
        .map(expense => ({
        ...expense,
        type: 'expense',
        displayAmount: expense.amount,
        displayName: `${expense.category.charAt(0).toUpperCase() + expense.category.slice(1)} - ${expense.batch?.name || 'Unknown Batch'}`,
      }))

      const combined = [...sales, ...expenses]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5)

      setRecentActivity(combined)
    } catch (error) {
      console.error('Error fetching recent activity:', error)
    }
  }

  const formatCurrency = (amount) => {
    return `Rs ${Math.round(amount).toLocaleString('en-IN')}`
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-farm-green-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-600 mt-1">Overview of your poultry farm operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Meat Batches */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Meat Batches</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.activeMeatBatches}</p>
            </div>
            <div className="bg-red-100 p-3 rounded-lg">
              <Drumstick className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </div>

        {/* Active Layer Batches */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Layer Batches</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.activeLayerBatches}</p>
            </div>
            <div className="bg-yellow-100 p-3 rounded-lg">
              <Egg className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(stats.totalRevenue)}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="flex items-center mt-2 text-sm text-green-600">
            <ArrowUpRight className="h-4 w-4 mr-1" />
            <span>Income</span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Expenses</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(stats.totalExpenses)}</p>
            </div>
            <div className="bg-red-100 p-3 rounded-lg">
              <TrendingDown className="h-6 w-6 text-red-600" />
            </div>
          </div>
          <div className="flex items-center mt-2 text-sm text-red-600">
            <ArrowDownRight className="h-4 w-4 mr-1" />
            <span>Costs</span>
          </div>
        </div>
      </div>

      {/* Net Profit Card */}
      <div className={`rounded-xl shadow-sm p-6 ${stats.netProfit >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Net Profit/Loss</p>
            <p className={`text-3xl font-bold mt-1 ${stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {stats.netProfit >= 0 ? '+' : ''}{formatCurrency(stats.netProfit)}
            </p>
          </div>
          <div className={`p-4 rounded-lg ${stats.netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
            <Wallet className={`h-8 w-8 ${stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`} />
          </div>
        </div>
      </div>

      {/* Active Batches Summary */}
      {batchSummaries.filter(s => s.status === 'active').length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Active Batches Breakdown</h3>
            <p className="text-sm text-gray-600 mt-1">Revenue, Expenses & Profit by Batch</p>
          </div>
          <div className="divide-y divide-gray-100">
            {batchSummaries
              .filter(s => s.status === 'active')
              .map((batch) => {
                const isProfitable = (batch.net_profit || 0) >= 0
                return (
                  <div key={batch.batch_id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${batch.type === 'meat' ? 'bg-red-100' : 'bg-yellow-100'}`}>
                          {batch.type === 'meat' ? (
                            <Drumstick className="h-5 w-5 text-red-600" />
                          ) : (
                            <Egg className="h-5 w-5 text-yellow-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{batch.name}</p>
                          <p className="text-sm text-gray-500">
                            {batch.initial_count} birds • {batch.type}
                          </p>
                        </div>
                      </div>
                      <div className={`text-right px-3 py-1 rounded-full ${isProfitable ? 'bg-green-100' : 'bg-red-100'}`}>
                        <p className={`font-semibold ${isProfitable ? 'text-green-600' : 'text-red-600'}`}>
                          {isProfitable ? '+' : ''}{formatCurrency(batch.net_profit || 0)}
                        </p>
                        <p className="text-xs text-gray-600">Net Profit</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pl-11">
                      <div className="bg-green-50 rounded-lg p-2">
                        <p className="text-xs text-green-600">Revenue (Sales)</p>
                        <p className="font-semibold text-green-700">{formatCurrency(batch.total_sales || 0)}</p>
                      </div>
                      <div className="bg-red-50 rounded-lg p-2">
                        <p className="text-xs text-red-600">Expenses</p>
                        <p className="font-semibold text-red-700">{formatCurrency(batch.total_expenses || 0)}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
          <p className="text-sm text-gray-600 mt-1">Latest transactions from your farm</p>
        </div>
        <div className="divide-y divide-gray-100">
          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>No recent activity found.</p>
              <p className="text-sm mt-1">Start by adding expenses or sales!</p>
            </div>
          ) : (
            recentActivity.map((activity) => (
              <div key={activity.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${activity.type === 'sale' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {activity.type === 'sale' ? (
                      <TrendingUp className="h-5 w-5 text-green-600" />
                    ) : (
                      <TrendingDown className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{activity.displayName}</p>
                    <p className="text-sm text-gray-600">{formatDate(activity.date)}</p>
                  </div>
                </div>
                <span className={`font-semibold ${activity.type === 'sale' ? 'text-green-600' : 'text-red-600'}`}>
                  {activity.type === 'sale' ? '+' : '-'}{formatCurrency(activity.displayAmount)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
