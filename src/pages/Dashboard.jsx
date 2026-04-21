import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { scoreService, charityService, profileService, drawService, winningsService } from '../services/api'
import { toast } from 'sonner'
import { Plus, Calendar, Trophy, Heart, Timer, History, CheckCircle2, Shield, DollarSign, Activity, ArrowUpRight, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, addMonths } from 'date-fns'
import { Skeleton } from '../components/ui/Skeleton'

const Dashboard = () => {
  const { user, profile, fetchProfile } = useAuth()
  const [scores, setScores] = useState([])
  const [charities, setCharities] = useState([])
  const [latestDraw, setLatestDraw] = useState(null)
  const [winnings, setWinnings] = useState([])
  const [newScore, setNewScore] = useState('')
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [editingScore, setEditingScore] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState('monthly')

  const navigate = useNavigate()
  
  useEffect(() => {
    if (profile?.role === 'admin') {
      navigate('/admin')
      return
    }
    loadData()
  }, [user, profile])

  const loadData = async () => {
    if (!user) return
    try {
      const [scoresData, charitiesData, drawData, winningsData] = await Promise.all([
        scoreService.getScores(user.id),
        charityService.getCharities(),
        drawService.getLatestDraw(),
        winningsService.getUserWinnings(user.id)
      ])
      setScores(scoresData)
      setCharities(charitiesData)
      setLatestDraw(drawData)
      setWinnings(winningsData)
    } catch (error) {
      console.error(error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const handleAddScore = async (e) => {
    e.preventDefault()
    if (profile?.subscription_status !== 'active') {
      toast.error('Active subscription required to enter scores')
      return
    }
    if (!newScore || newScore < 1 || newScore > 45) {
      toast.error('Score must be between 1 and 45')
      return
    }

    setActionLoading(true)
    try {
      if (editingScore) {
        await scoreService.updateScore(editingScore.id, { score: parseInt(newScore), date: newDate })
        toast.success('Score updated!')
      } else {
        await scoreService.addScore(user.id, parseInt(newScore), newDate)
        toast.success('Score added successfully!')
      }
      setNewScore('')
      setEditingScore(null)
      loadData()
    } catch (error) {
      toast.error(error.message.includes('duplicate') ? 'A score already exists for this date' : error.message)
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteScore = async (id) => {
    if (!window.confirm('Delete this score?')) return
    try {
      await scoreService.deleteScore(id)
      toast.success('Score removed')
      loadData()
    } catch (error) {
      toast.error('Delete failed')
    }
  }

  const handleSubscribeMock = async (plan) => {
    setActionLoading(true)
    setShowPayModal(true)
    
    // Simulate a realistic payment processing delay
    setTimeout(async () => {
      try {
        const renewalDate = plan === 'monthly' ? addMonths(new Date(), 1) : addMonths(new Date(), 12)
        
        await profileService.updateProfile(user.id, {
          subscription_status: 'active',
          subscription_plan: plan,
          renewal_date: renewalDate.toISOString()
        })
        
        toast.success(`Successfully subscribed to ${plan} plan!`)
        setShowPayModal(false)
        
        // Ensure fetchProfile gets both ID and Email for a perfect refresh
        await fetchProfile(user.id, user.email)
      } catch (error) {
        console.error('Subscription error:', error)
        toast.error('Subscription failed. Please try again.')
      } finally {
        setActionLoading(false)
      }
    }, 800) // Fast, snappy response for a better performance feel
  }

  const handleSelectCharity = async (charityId) => {
    try {
      await profileService.updateProfile(user.id, { charity_id: charityId })
      toast.success('Charity partner updated!')
      fetchProfile(user.id, user.email)
    } catch (error) {
      toast.error('Failed to update charity')
    }
  }

  const handleUpdateCharityPercent = async (val) => {
    try {
      await profileService.updateProfile(user.id, { charity_percent: parseInt(val) })
      toast.success(`Donation increased to ${val}%!`)
      fetchProfile(user.id, user.email)
    } catch (error) {
      toast.error('Failed to update percentage')
    }
  }

  const getMatchCount = (drawNumbers) => {
    if (!drawNumbers || !scores.length) return 0
    const userNumbers = scores.map(s => s.score)
    return drawNumbers.filter(n => userNumbers.includes(n)).length
  }

  const totalWon = winnings.reduce((acc, curr) => acc + parseFloat(curr.amount), 0)

  return (
    <div className="space-y-8 pb-12">
      {/* Header section */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-4 w-96" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-black tracking-tight text-text-main">Welcome, Hero</h1>
                {profile?.role === 'admin' && (
                  <span className="px-3 py-1 bg-primary text-white text-[10px] font-black uppercase rounded-full tracking-widest leading-none">Admin</span>
                )}
              </div>
              <p className="text-text-muted mt-1">Consistency in the game, impact in the world.</p>
            </>
          )}
        </div>
        
        <div className="flex items-center gap-4">
          <div className="bg-surface p-3 px-6 rounded-2xl border border-border shadow-sm flex flex-col items-end">
            <p className="text-[10px] text-text-muted font-bold uppercase tracking-wider">Total Impact</p>
            <p className="font-black text-xl text-primary">{(totalWon * 0.1).toFixed(2)} USD</p>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Column - Main Content */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* Subscription Status Card */}
          <section className="relative overflow-hidden group">
            <div className={`glass-card p-0 transition-all duration-500 overflow-hidden ${profile?.subscription_status === 'active' ? 'border-primary/20' : 'border-amber-200'}`}>
              <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-border">
                <div className="flex-1 p-8 space-y-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Shield className={`w-5 h-5 ${profile?.subscription_status === 'active' ? 'text-primary' : 'text-amber-500'}`} />
                        <h2 className="text-sm font-black uppercase tracking-widest text-text-muted">Membership Status</h2>
                      </div>
                      <p className={`text-4xl font-black ${profile?.subscription_status === 'active' ? 'text-primary' : 'text-amber-600'}`}>
                        {profile?.subscription_status === 'active' ? 'Active Hero' : 'Inactive'}
                      </p>
                    </div>
                    {profile?.subscription_status === 'active' && (
                      <div className="px-4 py-2 bg-primary/10 rounded-xl text-primary font-bold text-xs uppercase">
                        {profile?.subscription_plan}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-8 items-center pt-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-text-muted uppercase tracking-wider">Renewal Date</p>
                      <p className="font-bold text-text-main">
                        {profile?.renewal_date ? format(new Date(profile.renewal_date), 'MMMM dd, yyyy') : 'No active plan'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-text-muted uppercase tracking-wider">Benefit Level</p>
                      <p className="font-bold text-text-main">Full Access + Weekly Draw</p>
                    </div>
                  </div>
                </div>

                <div className="md:w-72 bg-slate-50/50 p-8 flex flex-col justify-center gap-4">
                  {profile?.subscription_status === 'active' ? (
                    <div className="space-y-4">
                      <p className="text-xs text-text-muted leading-relaxed font-medium">Thank you for your continued support of our charity partners.</p>
                      <button className="w-full btn-primary bg-slate-900 hover:bg-slate-800 py-3 text-sm">Manage Billing</button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-xs text-text-muted font-medium">Unlock full platform features and help your chosen charity.</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => handleSubscribeMock('monthly')}
                          disabled={actionLoading}
                          className="btn-primary py-3 text-[10px] uppercase font-black"
                        >
                          Monthly ($15)
                        </button>
                        <button 
                          onClick={() => handleSubscribeMock('yearly')}
                          disabled={actionLoading}
                          className="btn-primary bg-slate-900 py-3 text-[10px] uppercase font-black"
                        >
                          Yearly ($150)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Scores & Participation Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="glass-card">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-lg">
                    <Plus className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="text-xl font-black text-text-main">Manual Score Entry</h2>
                </div>
              </div>
              
              <form onSubmit={handleAddScore} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">Golf Score (Stableford 1-45)</label>
                    <input 
                      type="number" 
                      min="1" max="45"
                      className="input-field w-full text-lg font-black"
                      placeholder="00"
                      value={newScore}
                      onChange={(e) => setNewScore(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">Date of Play</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="date"
                        className="input-field w-full pl-12"
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
                <button 
                  type="submit" 
                  disabled={actionLoading || profile?.subscription_status !== 'active'}
                  className="btn-primary w-full py-4 text-lg font-black flex items-center justify-center gap-3"
                >
                  {actionLoading ? 'Saving...' : (
                    <>
                      Save Record
                      <ArrowUpRight className="w-5 h-5" />
                    </>
                  )}
                </button>
                {profile?.subscription_status !== 'active' && (
                  <p className="text-[10px] text-center text-amber-600 font-bold uppercase mt-2">Active subscription required</p>
                )}
              </form>
            </section>

            <section className="glass-card">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-lg">
                    <History className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="text-xl font-black text-text-main">Performance Track</h2>
                </div>
                <span className="text-[10px] font-black px-3 py-1 bg-slate-100 rounded-full tracking-widest">{scores.length} / 5</span>
              </div>

              <div className="space-y-3">
                {scores.length === 0 ? (
                  <div className="py-12 text-center text-text-muted italic border-2 border-dashed border-border rounded-2xl">
                    No scores recorded yet.
                  </div>
                ) : (
                  scores.map((s, i) => (
                    <motion.div 
                      key={s.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-4 rounded-xl border flex items-center justify-between transition-all group hover:border-primary/20 hover:bg-slate-50 ${i === 0 ? 'bg-primary/5 border-primary/10' : 'bg-surface border-border'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white border border-border flex items-center justify-center text-xl font-black text-text-main shadow-sm">
                          {s.score}
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-text-muted uppercase tracking-wider">{format(new Date(s.date), 'MMMM dd, yyyy')}</p>
                          <p className="text-xs font-bold text-text-main">Stableford Format</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                            setEditingScore(s)
                            setNewScore(s.score.toString())
                            setNewDate(s.date)
                          }}
                          className="p-2 text-slate-400 hover:text-primary hover:bg-white rounded-lg border border-transparent hover:border-border transition-all"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteScore(s.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100 transition-all"
                        >
                          <Timer className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Participation & Winnings History */}
          <section className="glass-card">
             <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-emerald-50 rounded-lg">
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <h2 className="text-xl font-black text-text-main">Winning Circle</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] uppercase font-black text-text-muted tracking-widest border-b border-border">
                    <th className="px-4 py-4">Draw Event</th>
                    <th className="px-4 py-4 text-center">Matches</th>
                    <th className="px-4 py-4 text-right">Prize Amount</th>
                    <th className="px-4 py-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {winnings.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-4 py-12 text-center text-text-muted italic">No winnings to report yet. The next draw is soon!</td>
                    </tr>
                  ) : (
                    winnings.map(win => (
                      <tr key={win.id} className="group hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-6 font-bold text-sm">Draw #{win.draw_id.slice(0, 8)}</td>
                        <td className="px-4 py-6 text-center">
                          <span className="px-3 py-1 bg-indigo-50 text-primary rounded-lg text-xs font-black">
                            {win.match_count} Match
                          </span>
                        </td>
                        <td className="px-4 py-6 text-right font-black text-emerald-600">${win.amount}</td>
                        <td className="px-4 py-6 text-center">
                          <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${win.payout_status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {win.payout_status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-8">
          
          {/* Latest Game Hub */}
          <section className="glass-card bg-slate-900 border-slate-800 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-12 bg-primary/20 rounded-full blur-3xl -mr-12 -mt-12" />
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-3">
                <Trophy className="w-6 h-6 text-primary fill-current" />
                <h3 className="text-lg font-black uppercase tracking-tighter">Draw Result</h3>
              </div>
              
              {latestDraw ? (
                <div className="space-y-8">
                  <div className="flex justify-between gap-2">
                    {latestDraw.numbers.map((n, i) => (
                      <div key={i} className="flex-1 aspect-square rounded-xl bg-white/10 border border-white/10 flex items-center justify-center font-black text-lg transition-transform hover:scale-110 hover:border-primary/50">
                        {n}
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-primary">
                      <span>Live Pool</span>
                      <Activity className="w-3 h-3 animate-pulse" />
                    </div>
                    <p className="text-3xl font-black">${latestDraw.prize_pool_total || 0}</p>
                    <p className="text-[9px] text-white/40 font-bold uppercase tracking-tighter">Your matches in last 5 rounds: {getMatchCount(latestDraw.numbers)}</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 space-y-4">
                  <Activity className="w-12 h-12 text-white/20 mx-auto animate-pulse" />
                  <p className="text-xs text-white/60">Waiting for next draw sequence...</p>
                </div>
              )}
            </div>
          </section>

          {/* Charity Impact Circle */}
          <section className="glass-card">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <Heart className="w-6 h-6 text-emerald-600 fill-emerald-600/10" />
                <h3 className="text-lg font-black uppercase tracking-tighter">My Cause</h3>
              </div>
            </div>

            <div className="space-y-4">
              {charities.map(charity => (
                <div key={charity.id} className="space-y-3">
                  <button
                    onClick={() => handleSelectCharity(charity.id)}
                    className={`w-full text-left p-4 rounded-2xl transition-all border flex items-center justify-between group ${
                      profile?.charity_id === charity.id ? 'bg-emerald-50 border-emerald-200' : 'bg-surface border-border hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="font-black text-sm text-text-main group-hover:text-emerald-700 transition-colors uppercase tracking-tight">{charity.name}</p>
                      <p className="text-[10px] text-text-muted font-bold uppercase tracking-wider">Base Impact: 10%</p>
                    </div>
                    {profile?.charity_id === charity.id && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  </button>
                  
                  {profile?.charity_id === charity.id && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="px-2 space-y-2">
                       <div className="flex justify-between text-[9px] font-black uppercase tracking-widest">
                         <span>Voluntary Impact</span>
                         <span className="text-primary">{profile?.charity_percent}%</span>
                       </div>
                       <input 
                        type="range" min="10" max="100" step="5"
                        value={profile?.charity_percent || 10}
                        onChange={(e) => handleUpdateCharityPercent(e.target.value)}
                        className="w-full accent-primary h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                       />
                    </motion.div>
                  )}
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>

      {/* Mock Payment Modal */}
      <AnimatePresence>
        {showPayModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
              onClick={() => !actionLoading && setShowPayModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.9, opacity: 0, y: 20 }} 
              className="bg-white rounded-[2rem] w-full max-w-md p-8 relative shadow-2xl space-y-8"
            >
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-2xl font-black text-text-main">Stripe Payment Gateway</h3>
                <p className="text-text-muted text-sm font-medium">Digital Heroes Membership - Monthly Plan</p>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-border flex justify-between items-center">
                  <p className="text-sm font-bold text-text-muted uppercase tracking-widest">Plan: <span className="text-primary">{selectedPlan}</span></p>
                  <p className="text-2xl font-black text-text-main">${selectedPlan === 'monthly' ? '15.00' : '150.00'}</p>
                </div>
                <div className="flex items-center gap-3 p-4 bg-primary/5 rounded-xl text-primary text-xs font-black uppercase">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing Secure Transaction...
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                   <motion.div initial={{ x: '-100%' }} animate={{ x: '100%' }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }} className="h-full bg-primary w-1/2 rounded-full" />
                 </div>
              </div>
              <p className="text-[10px] text-center text-text-muted font-bold uppercase tracking-widest leading-relaxed">
                PCI-DSS Compliant Encryption <br />
                Do not close this window
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Dashboard

