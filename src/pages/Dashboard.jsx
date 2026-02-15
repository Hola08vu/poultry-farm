import React, { useState, useEffect } from 'react'
import { Users, TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalBreeds: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
  })
  const [recentActivity, setRecentActivity] = useState([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      // Fetch total breeds count
      const { count: breedsCount } = await supabase
        .from('breeds')
        .select('*', { count: 'exact', head: true })

      // Fetch total revenue
      const { data: salesData } = await supabase
        .from('sales')
        .select('total_revenue')

      const totalRevenue = salesData?.reduce((sum, sale) => sum + Number(sale.total_revenue), 0) || 0

      // Fetch total expenses
      const { data: expensesData } = await supabase
        .from('expenses')
        .select('amount')

      const totalExpenses = expensesData?.reduce((sum, expense) => sum + Number(expense.amount), 0) || 0

      setStats({
        totalBreeds: breedsCount || 0,
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
      })

      // Fetch recent activity (last 5 transactions)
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
          breed:breeds(name)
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
          breed:breeds(name)
        `)
        .order('created_at', { ascending: false })
        .limit(3)

      // Combine and sort by date
      const sales = (recentSales || []).map(sale => ({
        ...sale,
        type: 'sale',
        displayAmount: sale.total_revenue,
        displayName: `Sale - ${sale.breed?.name || 'Unknown Breed'}`,
      }))

      const expenses = (recentExpenses || []).map(expense => ({
        ...expense,
        type: 'expense',
        displayAmount: expense.amount,
        displayName: `${expense.category.charAt(0).toUpperCase() + expense.category.slice(1)} - ${expense.breed?.name || 'General'}`,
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
    return `rs ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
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
        {/* Total Breeds */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Breeds</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalBreeds}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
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

        {/* Net Profit */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Net Profit</p>
              <p className={`text-2xl font-bold mt-1 ${stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(stats.netProfit)}
              </p>
            </div>
            <div className={`p-3 rounded-lg ${stats.netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              <Wallet className={`h-6 w-6 ${stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`} />
            </div>
          </div>
          <div className={`flex items-center mt-2 text-sm ${stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {stats.netProfit >= 0 ? (
              <>
                <ArrowUpRight className="h-4 w-4 mr-1" />
                <span>Profit</span>
              </>
            ) : (
              <>
                <ArrowDownRight className="h-4 w-4 mr-1" />
                <span>Loss</span>
              </>
            )}
          </div>
        </div>
      </div>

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
