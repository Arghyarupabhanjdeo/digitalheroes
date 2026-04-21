import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    // No bypass - purely database driven flow

      // Pure database flow
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      const currentUser = session?.user ?? null
      setUser(currentUser)

      if (currentUser) {
        await fetchOrCreateProfile(currentUser.id, currentUser.email)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const fetchOrCreateProfile = async (uid, email) => {
    try {
      let { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single()

      if (error && error.code === 'PGRST116') {
        const { count } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })

        const isFirstUser = count === 0
        const initialRole = isFirstUser ? 'admin' : 'user'
        const initialSub = isFirstUser ? 'active' : 'inactive'

        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert([{ id: uid, email: email, role: initialRole, subscription_status: initialSub }])
          .select()
          .single()
        
        if (insertError) throw insertError
        data = newProfile
      } else if (error) {
        throw error
      } else {
        // Dynamic role check - no hardcoded admin lists
      }

      setProfile(data)
      return data
    } catch (error) {
      console.error('Error fetching/creating profile:', error.message)
      return null
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email, password) => {
    setLoading(true)
    const normalizedEmail = email.trim().toLowerCase()

    // Pure Supabase Auth - No Bypass
    const { data: authData, error } = await supabase.auth.signInWithPassword({ 
      email: normalizedEmail, 
      password 
    })
    
    if (error) throw error
    
    // Explicitly fetch profile to ensure it's loaded before returning
    const profileData = await fetchOrCreateProfile(authData.user.id, authData.user.email)
    return { user: authData.user, profile: profileData }
  }

  const signOut = async () => {
    // 1. Clear local state and bypass storage
    setUser(null)
    setProfile(null)
    sessionStorage.removeItem('dh_hero_session')
    
    try {
      await supabase.auth.signOut()
    } catch (error) {
      console.error('Error during signOut:', error)
    } finally {
      localStorage.removeItem('supabase.auth.token')
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.includes('supabase.auth.token')) {
          localStorage.removeItem(key)
        }
      }
      // Force reload to clear all state
      window.location.assign('/')
    }
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signOut, fetchProfile: fetchOrCreateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
