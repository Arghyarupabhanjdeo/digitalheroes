import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { drawService, charityService, profileService, winningsService } from '../services/api'
import { toast } from 'sonner'
import { Users, Play, Trophy, User, ArrowRight, Heart, DollarSign, BarChart3, Settings, Plus, Search, Edit2, Check, X, Loader2, Save, Trash2, PieChart, Shield } from 'lucide-react'
import { format } from 'date-fns'
import { Skeleton } from '../components/ui/Skeleton'
import { motion, AnimatePresence } from 'framer-motion'

const Admin = () => {
  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [draws, setDraws] = useState([])
  const [charities, setCharities] = useState([])
  const [winnings, setWinnings] = useState([])
  const [loading, setLoading] = useState(true)
  const [drawing, setDrawing] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [editingCharity, setEditingCharity] = useState(null)
  const [showUserModal, setShowUserModal] = useState(false)
  const [drawConfig, setDrawConfig] = useState({ logic: 'random', prizePool: 1000 })

  useEffect(() => {
    loadAdminData()
  }, [])

  const loadAdminData = async () => {
    try {
      const [profilesData, drawsData, charitiesData, winningsData] = await Promise.all([
        profileService.getAllProfiles(),
        drawService.getDraws(),
        charityService.getCharities(),
        winningsService.getAllWinnings()
      ])
      
      setUsers(profilesData || [])
      setDraws(drawsData || [])
      setCharities(charitiesData || [])
      setWinnings(winningsData || [])
    } catch (error) {
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  const handleRunDraw = async () => {
    setDrawing(true)
    try {
      await drawService.runDraw(drawConfig.logic, drawConfig.prizePool)
      toast.success('Draw sequence executed and winners notified!')
      loadAdminData()
    } catch (error) {
      toast.error('Failed to execute draw')
    } finally {
      setDrawing(false)
    }
  }

  const handleUpdatePayout = async (winId, status) => {
    try {
      await winningsService.updatePayoutStatus(winId, status)
      toast.success(`Payout marked as ${status}`)
      loadAdminData()
    } catch (error) {
      toast.error('Failed to update payout')
    }
  }

  const handleSaveCharity = async (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const charityData = {
      name: formData.get('name'),
      description: formData.get('description')
    }

    try {
      if (editingCharity?.id) {
        await charityService.updateCharity(editingCharity.id, charityData)
        toast.success('Charity updated')
      } else {
        await charityService.createCharity(charityData)
        toast.success('Charity added')
      }
      setEditingCharity(null)
      loadAdminData()
    } catch (error) {
      toast.error('Operation failed')
    }
  }

  const handleUpdateUser = async (uid, updates) => {
    try {
      await profileService.updateProfile(uid, updates)
      toast.success('User updated')
      loadAdminData()
    } catch (error) {
      toast.error('Update failed')
    }
  }

  const handleDeleteUserScore = async (scoreId) => {
    if (!window.confirm('Delete this score?')) return
    try {
      await scoreService.deleteScore(scoreId)
      toast.success('Score removed')
      // Update local selected user
      setSelectedUser(prev => ({
        ...prev,
        scores: prev.scores.filter(s => s.id !== scoreId)
      }))
      loadAdminData()
    } catch (error) {
      toast.error('Failed to remove score')
    }
  }

  const handleDeleteCharity = async (id) => {
    if (!window.confirm('Are you sure? This cannot be undone.')) return
    try {
      await charityService.deleteCharity(id)
      toast.success('Charity removed')
      loadAdminData()
    } catch (error) {
      toast.error('Delete failed')
    }
  }

  const filteredUsers = users.filter(u => u.email.toLowerCase().includes(searchTerm.toLowerCase()))

  const stats = {
    totalUsers: users.length,
    activeSubs: users.filter(u => u.subscription_status === 'active').length,
    totalPools: draws.reduce((acc, curr) => acc + (curr.prize_pool_total || 0), 0),
    totalImpact: winnings.reduce((acc, curr) => acc + (parseFloat(curr.amount) * 0.1), 0).toFixed(2),
  }

  const tabs = [
    { id: 'users', label: 'User Monitor', icon: Users },
    { id: 'draws', label: 'Draw Engine', icon: Play },
    { id: 'charities', label: 'Charity CRUD', icon: Heart },
    { id: 'winners', label: 'Payout Control', icon: DollarSign },
    { id: 'analytics', label: 'System Reports', icon: BarChart3 }
  ]

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex-1">
          <h1 className="text-4xl font-black tracking-tight text-text-main">Admin Command</h1>
          <p className="text-text-muted mt-1 font-medium italic">Operational control for Digital Heroes platform.</p>
        </div>
        
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-border shadow-inner">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id ? 'bg-white shadow-md text-primary' : 'text-text-muted hover:text-text-main'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="hidden lg:inline">{tab.label}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-[60vh]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* USERS TAB */}
            {activeTab === 'users' && (
              <section className="glass-card">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-black text-text-main">Global User Directory</h2>
                    <p className="text-[10px] text-text-muted font-black uppercase tracking-widest leading-none">Status & Score Verification</p>
                  </div>
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="Search email..." 
                      className="input-field w-full pl-10 h-11"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border text-[10px] uppercase font-black text-text-muted tracking-widest">
                        <th className="px-4 py-4">Player ID / Email</th>
                        <th className="px-4 py-4 text-center">Subscription</th>
                        <th className="px-4 py-4">Current Score Stack</th>
                        <th className="px-4 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredUsers.map(user => (
                        <tr key={user.id} className="group hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-6">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center border border-border">
                                <User className="w-4 h-4 text-slate-500" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-text-main">{user.email}</span>
                                <span className="text-[9px] font-black text-text-muted uppercase leading-none">{user.role}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-6 text-center">
                            <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full ${user.subscription_status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {user.subscription_status}
                            </span>
                          </td>
                          <td className="px-4 py-6">
                            <div className="flex gap-1.5 flex-wrap">
                              {user.scores?.map((s, i) => (
                                <div key={i} className="w-7 h-7 rounded-sm bg-white border border-border flex items-center justify-center text-[10px] font-black shadow-sm" title={s.date}>
                                  {s.score}
                                </div>
                              ))}
                              {(!user.scores || user.scores.length === 0) && <span className="text-xs italic text-slate-400">Neutral</span>}
                            </div>
                          </td>
                          <td className="px-4 py-6 text-right">
                             <button 
                              onClick={() => {
                                setSelectedUser(user)
                                setShowUserModal(true)
                              }}
                              className="p-2 text-slate-300 hover:text-primary transition-all rounded-lg hover:bg-white border border-transparent hover:border-border"
                             >
                               <Edit2 className="w-4 h-4" />
                             </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* USER MANAGEMENT MODAL */}
                <AnimatePresence>
                  {showUserModal && selectedUser && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowUserModal(false)} />
                      <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} className="bg-white rounded-3xl w-full max-w-xl p-8 relative shadow-2xl space-y-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                              <Settings className="w-6 h-6 text-primary" />
                            </div>
                            <div className="flex flex-col">
                              <h3 className="text-xl font-black text-text-main">{selectedUser.email}</h3>
                              <span className="text-[10px] font-black uppercase text-text-muted">Master Control: {selectedUser.id}</span>
                            </div>
                          </div>
                          <button onClick={() => setShowUserModal(false)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400">
                             <X className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                           <div className="space-y-3">
                             <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Subscription Override</label>
                             <div className="flex gap-2">
                               <button 
                                onClick={() => handleUpdateUser(selectedUser.id, { subscription_status: 'active' })}
                                className={`flex-1 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${selectedUser.subscription_status === 'active' ? 'bg-emerald-50 border-emerald-500 text-emerald-600' : 'bg-surface border-border text-slate-400 hover:border-emerald-200'}`}>
                                 Activate
                               </button>
                               <button 
                                onClick={() => handleUpdateUser(selectedUser.id, { subscription_status: 'inactive' })}
                                className={`flex-1 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${selectedUser.subscription_status === 'inactive' ? 'bg-amber-50 border-amber-500 text-amber-600' : 'bg-surface border-border text-slate-400 hover:border-amber-200'}`}>
                                 Suspend
                               </button>
                             </div>
                           </div>
                           <div className="space-y-3">
                             <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Role Assignment</label>
                             <div className="flex gap-2">
                               <button 
                                onClick={() => handleUpdateUser(selectedUser.id, { role: 'admin' })}
                                className={`flex-1 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${selectedUser.role === 'admin' ? 'bg-primary/5 border-primary text-primary' : 'bg-surface border-border text-slate-400'}`}>
                                 Admin
                               </button>
                               <button 
                                onClick={() => handleUpdateUser(selectedUser.id, { role: 'user' })}
                                className={`flex-1 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${selectedUser.role === 'user' ? 'bg-slate-100 border-slate-300 text-slate-600' : 'bg-surface border-border text-slate-400'}`}>
                                 Player
                               </button>
                             </div>
                           </div>
                        </div>

                        <div className="space-y-4">
                           <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Score Entry Audit</label>
                           <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                              {selectedUser.scores?.map((s) => (
                                <div key={s.id} className="p-4 bg-slate-50 border border-border rounded-2xl flex items-center justify-between group">
                                  <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-white border border-border rounded-lg flex items-center justify-center font-black text-text-main">
                                      {s.score}
                                    </div>
                                    <span className="text-xs font-bold text-text-muted tracking-tight">{format(new Date(s.date), 'MMMM dd, yyyy')}</span>
                                  </div>
                                  <button 
                                    onClick={() => handleDeleteUserScore(s.id)}
                                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-white rounded-lg transition-all border border-transparent hover:border-red-100"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                              {(!selectedUser.scores || selectedUser.scores.length === 0) && (
                                <p className="text-center py-6 text-xs text-slate-400 italic">No score history found.</p>
                              )}
                           </div>
                        </div>

                        <button onClick={() => setShowUserModal(false)} className="w-full btn-primary py-4 font-black text-sm uppercase">Close Terminal</button>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </section>
            )}

            {/* DRAWS TAB */}
            {activeTab === 'draws' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <section className="glass-card lg:col-span-1 h-fit space-y-8">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-black text-text-main">Draw Setup</h2>
                    <p className="text-[10px] text-text-muted font-black uppercase tracking-widest leading-none">Sequence Parameters</p>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-xs font-black text-text-main uppercase tracking-widest">Draw Logic</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => setDrawConfig({...drawConfig, logic: 'random'})}
                          className={`p-4 rounded-2xl border text-sm font-bold flex flex-col items-center gap-2 transition-all ${drawConfig.logic === 'random' ? 'bg-primary/5 border-primary text-primary' : 'bg-surface border-border text-text-muted hover:bg-slate-50'}`}
                        >
                          <BarChart3 className="w-5 h-5" />
                          Pure Random
                        </button>
                        <button 
                          onClick={() => setDrawConfig({...drawConfig, logic: 'algorithmic'})}
                          className={`p-4 rounded-2xl border text-sm font-bold flex flex-col items-center gap-2 transition-all ${drawConfig.logic === 'algorithmic' ? 'bg-primary/5 border-primary text-primary' : 'bg-surface border-border text-text-muted hover:bg-slate-50'}`}
                        >
                          <PieChart className="w-5 h-5" />
                          Algorithmic
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-xs font-black text-text-main uppercase tracking-widest">Prize Pool (USD)</label>
                      <input 
                        type="number" 
                        className="input-field w-full font-black text-xl py-4"
                        value={drawConfig.prizePool}
                        onChange={(e) => setDrawConfig({...drawConfig, prizePool: parseInt(e.target.value)})}
                      />
                    </div>

                    <button 
                      onClick={handleRunDraw}
                      disabled={drawing}
                      className="w-full btn-primary py-6 flex items-center justify-center gap-3 text-lg font-black shadow-xl shadow-primary/20"
                    >
                      {drawing ? <Loader2 className="w-6 h-6 animate-spin" /> : <Play className="w-6 h-6 fill-current" />}
                      Execute Sequence
                    </button>
                  </div>
                </section>

                <section className="lg:col-span-2 glass-card">
                  <h2 className="text-xl font-black mb-8 text-text-main">Historical Sequence Registry</h2>
                  <div className="space-y-4">
                    {draws.map(draw => (
                      <div key={draw.id} className="p-6 bg-slate-50 border border-border rounded-[2rem] flex flex-wrap items-center justify-between gap-6">
                        <div className="space-y-1">
                          <p className="text-[10px] font-black text-text-muted uppercase tracking-widest leading-none">{format(new Date(draw.created_at), 'MMMM dd, yyyy')}</p>
                          <p className="text-sm font-bold text-text-main">Batch #{draw.id.slice(0, 8)}</p>
                          <span className="px-2 py-0.5 bg-indigo-100 text-primary text-[8px] font-black uppercase rounded">{draw.logic_type}</span>
                        </div>
                        <div className="flex gap-2">
                          {draw.numbers.map((n, i) => (
                            <div key={i} className="w-10 h-10 rounded-full bg-white border border-border flex items-center justify-center font-black text-emerald-600 shadow-sm transition-transform hover:scale-110">
                              {n}
                            </div>
                          ))}
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black text-text-muted uppercase tracking-widest leading-none">Pool Reward</p>
                          <p className="text-xl font-black text-text-main">${draw.prize_pool_total}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* CHARITIES TAB */}
            {activeTab === 'charities' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <section className="glass-card">
                   <div className="flex items-center justify-between mb-8">
                    <div className="space-y-1">
                      <h2 className="text-2xl font-black text-text-main">{editingCharity ? 'Edit Partner' : 'New Strategic Partner'}</h2>
                      <p className="text-[10px] text-text-muted font-black uppercase tracking-widest leading-none">Non-Profit Management</p>
                    </div>
                    {editingCharity && (
                      <button onClick={() => setEditingCharity(null)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSaveCharity} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">Entity Name</label>
                      <input 
                        name="name" 
                        required
                        className="input-field w-full font-bold"
                        placeholder="e.g. Clean Oceans Initiative"
                        defaultValue={editingCharity?.name}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">Mission Overview</label>
                      <textarea 
                        name="description" 
                        required
                        rows="4" 
                        className="input-field w-full font-medium"
                        placeholder="Detailed impact summary..."
                        defaultValue={editingCharity?.description}
                      />
                    </div>
                    <button type="submit" className="w-full btn-primary py-4 flex items-center justify-center gap-2 font-black">
                      <Save className="w-5 h-5" />
                      Commit Partner Data
                    </button>
                  </form>
                </section>

                <section className="space-y-4">
                  {charities.map(charity => (
                    <div key={charity.id} className="glass-card flex items-start justify-between gap-6 group hover:border-primary/20">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-emerald-50 rounded-lg">
                            <Heart className="w-5 h-5 text-emerald-600 fill-emerald-600/10" />
                          </div>
                          <h3 className="text-xl font-bold text-text-main">{charity.name}</h3>
                        </div>
                        <p className="text-sm text-text-muted leading-relaxed line-clamp-2">{charity.description}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                         <button 
                          onClick={() => setEditingCharity(charity)}
                          className="p-3 text-slate-300 hover:text-primary transition-all hover:bg-slate-50 border border-transparent hover:border-border rounded-xl"
                        >
                           <Edit2 className="w-4 h-4" />
                         </button>
                         <button 
                          onClick={() => handleDeleteCharity(charity.id)}
                          className="p-3 text-slate-300 hover:text-red-500 transition-all hover:bg-red-50 border border-transparent hover:border-red-100 rounded-xl"
                        >
                           <Trash2 className="w-4 h-4" />
                         </button>
                      </div>
                    </div>
                  ))}
                </section>
              </div>
            )}

            {/* WINNERS TAB */}
            {activeTab === 'winners' && (
              <section className="glass-card">
                 <div className="space-y-1 mb-8">
                    <h2 className="text-2xl font-black text-text-main">Prize Fulfillment Protocol</h2>
                    <p className="text-[10px] text-text-muted font-black uppercase tracking-widest leading-none">Verification & Transaction Approval</p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-border text-[10px] uppercase font-black text-text-muted tracking-widest">
                          <th className="px-4 py-4">Winner Details</th>
                          <th className="px-4 py-4">Draw Origin</th>
                          <th className="px-4 py-4 text-center">Match Strength</th>
                          <th className="px-4 py-4 text-right">Prize (USD)</th>
                          <th className="px-4 py-4 text-center">Protocol Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {winnings.map(win => (
                          <tr key={win.id} className="group hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-6 font-bold truncate max-w-[200px]">{win.profiles?.email}</td>
                            <td className="px-4 py-6 text-sm text-text-muted font-black uppercase tracking-tighter">#{win.draw_id.slice(0, 8)}</td>
                            <td className="px-4 py-6 text-center">
                              <span className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-black rounded-lg uppercase tracking-tighter">
                                {win.match_count} Matches
                              </span>
                            </td>
                            <td className="px-4 py-6 text-right font-black text-emerald-600 text-lg">${win.amount}</td>
                            <td className="px-4 py-6">
                              <div className="flex items-center justify-center gap-2">
                                {win.payout_status === 'pending' ? (
                                  <>
                                    <button 
                                      onClick={() => handleUpdatePayout(win.id, 'paid')}
                                      className="p-2 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                      title="Approve Payout"
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                    <button 
                                      onClick={() => handleUpdatePayout(win.id, 'rejected')}
                                      className="p-2 bg-red-50 text-red-500 rounded-lg border border-red-100 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                      title="Deny Payout"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </>
                                ) : (
                                  <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${win.payout_status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                    {win.payout_status}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
              </section>
            )}

            {/* ANALYTICS TAB */}
            {activeTab === 'analytics' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                   {[
                     { label: 'Total Enrolled', value: stats.totalUsers, icon: Users, color: 'text-indigo-500', sub: 'Verified accounts' },
                     { label: 'Prime Members', value: stats.activeSubs, icon: Shield, color: 'text-primary', sub: 'Subscription conversion' },
                     { label: 'Game Liquidity', value: `$${stats.totalPools}`, icon: Play, color: 'text-amber-500', sub: 'All-time prize pools' },
                     { label: 'Social Impact', value: `$${stats.totalImpact}`, icon: Heart, color: 'text-rose-500', sub: 'Estimated charity feed' },
                   ].map((item, i) => (
                     <div key={i} className="glass-card group hover:-translate-y-1 transition-all">
                        <div className="flex items-start justify-between mb-4">
                          <div className={`p-3 bg-slate-50 rounded-2xl group-hover:bg-white transition-colors border border-border shadow-sm`}>
                            <item.icon className={`w-6 h-6 ${item.color}`} />
                          </div>
                          <span className="text-emerald-500 font-black text-[10px] uppercase tracking-widest">+12.4%</span>
                        </div>
                        <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-1">{item.label}</p>
                        <h3 className="text-3xl font-black text-text-main">{item.value}</h3>
                        <p className="text-[9px] text-slate-400 mt-2 font-bold italic">{item.sub}</p>
                     </div>
                   ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                   <div className="lg:col-span-2 glass-card h-[400px] flex flex-col items-center justify-center border-dashed text-slate-300">
                     <BarChart3 className="w-16 h-16 mb-4 opacity-50" />
                     <p className="font-bold text-sm uppercase tracking-widest">Growth Vector Analysis (Coming Soon)</p>
                   </div>
                   <div className="glass-card h-[400px] flex flex-col items-center justify-center border-dashed text-slate-300">
                     <PieChart className="w-16 h-16 mb-4 opacity-50" />
                     <p className="font-bold text-sm uppercase tracking-widest">Share Distribution</p>
                   </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

export default Admin

