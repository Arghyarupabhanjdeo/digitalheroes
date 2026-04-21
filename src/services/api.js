import { supabase } from '../lib/supabase'

export const authService = {
  signUp: async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    
    // Standard signup - Profile created via DB Trigger
    return data
  },
  
  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }
}

export const profileService = {
  getProfile: async (uid) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*, charities(*)')
      .eq('id', uid)
      .single()
    if (error) throw error
    return data
  },

  updateProfile: async (uid, updates) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', uid)
      .select()
      .single()
    if (error) throw error
    return data
  },

  getAllProfiles: async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*, scores(*)')
    if (error) throw error
    return data
  }
}

export const scoreService = {
  getScores: async (uid) => {
    const { data, error } = await supabase
      .from('scores')
      .select('*')
      .eq('user_id', uid)
      .order('date', { ascending: false })
    if (error) throw error
    return data
  },

  addScore: async (uid, score, date) => {
    const { data, error } = await supabase
      .from('scores')
      .insert([{ user_id: uid, score, date }])
      .select()
    if (error) throw error
    return data
  },

  updateScore: async (scoreId, updates) => {
    const { data, error } = await supabase
      .from('scores')
      .update(updates)
      .eq('id', scoreId)
      .select()
    if (error) throw error
    return data
  },

  deleteScore: async (scoreId) => {
    const { error } = await supabase
      .from('scores')
      .delete()
      .eq('id', scoreId)
    if (error) throw error
  }
}

export const charityService = {
  getCharities: async () => {
    const { data, error } = await supabase
      .from('charities')
      .select('*')
    if (error) throw error
    return data
  },

  createCharity: async (charity) => {
    const { data, error } = await supabase
      .from('charities')
      .insert([charity])
      .select()
      .single()
    if (error) throw error
    return data
  },

  updateCharity: async (id, updates) => {
    const { data, error } = await supabase
      .from('charities')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  deleteCharity: async (id) => {
    const { error } = await supabase
      .from('charities')
      .delete()
      .eq('id', id)
    if (error) throw error
  }
}

export const drawService = {
  getDraws: async () => {
    const { data, error } = await supabase
      .from('draws')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data
  },

  getLatestDraw: async () => {
    const { data, error } = await supabase
      .from('draws')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  runDraw: async (logicType = 'random', prizePoolTotal = 1000) => {
    let numbers = []
    
    if (logicType === 'random') {
      while (numbers.length < 5) {
        const n = Math.floor(Math.random() * 45) + 1
        if (!numbers.includes(n)) numbers.push(n)
      }
    } else {
      // Algorithmic: weighted by least frequent scores
      const { data: scores } = await supabase.from('scores').select('score')
      const freq = {}
      scores?.forEach(s => freq[s.score] = (freq[s.score] || 0) + 1)
      const possible = Array.from({length: 45}, (_, i) => i + 1)
      possible.sort((a, b) => (freq[a] || 0) - (freq[b] || 0))
      numbers = possible.slice(0, 5)
    }
    
    const { data: draw, error } = await supabase
      .from('draws')
      .insert([{ numbers, logic_type: logicType, prize_pool_total: prizePoolTotal, status: 'published' }])
      .select()
      .single()
    
    if (error) throw error

    // Calculate Winners & Distribution
    const { data: profiles } = await supabase.from('profiles').select('id, scores(score)')
    const winnings = []

    profiles?.forEach(p => {
      const userNumbers = p.scores?.map(s => s.score) || []
      const matches = draw.numbers.filter(n => userNumbers.includes(n)).length
      
      if (matches >= 3) {
        let poolShare = 0
        if (matches === 5) poolShare = 0.40
        else if (matches === 4) poolShare = 0.35
        else if (matches === 3) poolShare = 0.25
        
        winnings.push({
          user_id: p.id,
          draw_id: draw.id,
          match_count: matches,
          amount: (draw.prize_pool_total * poolShare).toFixed(2),
          payout_status: 'pending'
        })
      }
    })

    if (winnings.length > 0) {
      const { error: winError } = await supabase.from('winnings').insert(winnings)
      if (winError) console.error('Error saving winnings:', winError)
    }

    return draw
  }
}

export const winningsService = {
  getUserWinnings: async (uid) => {
    const { data, error } = await supabase
      .from('winnings')
      .select('*, draws(*)')
      .eq('user_id', uid)
    if (error) throw error
    return data
  },

  getAllWinnings: async () => {
    const { data, error } = await supabase
      .from('winnings')
      .select('*, profiles(email), draws(*)')
    if (error) throw error
    return data
  },

  updatePayoutStatus: async (id, status) => {
    const { data, error } = await supabase
      .from('winnings')
      .update({ payout_status: status })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }
}
