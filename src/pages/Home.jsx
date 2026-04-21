import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Trophy, Heart, Users, ArrowRight, CheckCircle2, Shield, Timer } from 'lucide-react'

const Home = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  }

  return (
    <div className="space-y-24 pb-24">
      {/* Hero Section */}
      <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden -mt-16 py-20 px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-50/50 to-white -z-10" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10 animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -z-10 animate-pulse" />
        
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="max-w-4xl mx-auto text-center space-y-8"
        >
          <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold uppercase tracking-widest">
            <Heart className="w-4 h-4 fill-current" />
            Impact Over Sport
          </motion.div>
          
          <motion.h1 
            variants={itemVariants}
            className="text-6xl md:text-8xl font-black text-text-main tracking-tighter leading-[0.9]"
          >
            Play Golf. <br />
            <span className="gradient-text">Change Lives.</span>
          </motion.h1>
          
          <motion.p variants={itemVariants} className="text-xl text-text-muted max-w-2xl mx-auto leading-relaxed">
            The modern platform where your Stableford scores contribute to global causes and enter you into life-changing prize draws.
          </motion.p>
          
          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup" className="btn-primary flex items-center gap-3 py-4 px-10 text-lg shadow-xl shadow-primary/20 hover:-translate-y-1">
              Start Your Journey
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a href="#how-it-works" className="px-10 py-4 font-bold text-text-main hover:text-primary transition-colors">
              How it works
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* Stats / Impact Section */}
      <motion.section 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12"
      >
        {[
          { label: 'Total Raised', value: '$840K+', icon: Heart, color: 'text-rose-500', bg: 'bg-rose-50' },
          { label: 'Prizes Awarded', value: '$2.1M', icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-50' },
          { label: 'Active Heroes', value: '12,400', icon: Users, color: 'text-indigo-500', bg: 'bg-indigo-50' },
        ].map((stat, i) => (
          <div key={i} className="flex flex-col items-center text-center space-y-4 p-8 rounded-3xl bg-surface border border-border shadow-sm">
            <div className={`p-4 ${stat.bg} rounded-2xl`}>
              <stat.icon className={`w-8 h-8 ${stat.color}`} />
            </div>
            <div>
              <h3 className="text-4xl font-black text-text-main">{stat.value}</h3>
              <p className="text-text-muted font-medium uppercase tracking-widest text-xs mt-1">{stat.label}</p>
            </div>
          </div>
        ))}
      </motion.section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 py-24 bg-surface rounded-[3rem] border border-border shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-24 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48" />
        
        <div className="text-center mb-20 space-y-4 relative z-10">
          <h2 className="text-4xl font-black text-text-main">The Selection Process</h2>
          <p className="text-text-muted max-w-xl mx-auto">Three simple steps to becoming a Digital Hero and changing the game forever.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-16 relative z-10">
          {[
            {
              title: 'Subscribe',
              desc: 'Choose a monthly or yearly plan. 10%+ of your fee goes directly to your selected charity.',
              icon: Shield
            },
            {
              title: 'Play & Record',
              desc: 'Enter your last 5 Stableford scores. Only your 5 most recent rounds are kept active.',
              icon: Timer
            },
            {
              title: 'Win & Donate',
              desc: 'Automatically enter the monthly draw. Match 3+ numbers to win and support causes.',
              icon: Trophy
            }
          ].map((item, i) => (
            <div key={i} className="relative group">
              <div className="text-8xl font-black text-slate-100 absolute -top-12 -left-4 -z-10 transition-transform group-hover:-translate-y-2">0{i+1}</div>
              <div className="space-y-4">
                <div className="w-12 h-12 bg-primary text-white rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
                  <item.icon className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-text-main">{item.title}</h3>
                <p className="text-text-muted leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Charities */}
      <section className="max-w-7xl mx-auto px-4 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-4xl font-black text-text-main tracking-tight">Our Global Partners</h2>
            <p className="text-text-muted max-w-md leading-relaxed text-lg">We partner with verified organizations to ensure your impact reaches those who need it most.</p>
          </div>
          <Link to="/signup" className="text-primary font-bold flex items-center gap-2 group">
            See all charities
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { name: 'Global Green Initiative', area: 'Environmental Sustainability' },
            { name: "Children's Hope Fund", area: 'Education & Healthcare' },
            { name: 'Clean Water Now', area: 'Resource Accessibility' },
          ].map((charity, i) => (
            <div key={i} className="glass-card hover:shadow-xl hover:border-primary/20 transition-all group cursor-pointer">
              <div className="aspect-video bg-slate-100 rounded-2xl mb-6 overflow-hidden flex items-center justify-center">
                <Heart className="w-12 h-12 text-slate-300 group-hover:scale-110 transition-transform" />
              </div>
              <h4 className="text-xl font-bold text-text-main group-hover:text-primary transition-colors">{charity.name}</h4>
              <p className="text-sm text-text-muted mt-1 font-medium">{charity.area}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="max-w-5xl mx-auto px-4 text-center space-y-10 py-12">
        <h2 className="text-5xl font-black text-text-main leading-tight">Ready to join the next <span className="text-primary italic">generation</span> of golf heroes?</h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <Link to="/signup" className="btn-primary py-5 px-12 text-xl">Sign Up Now</Link>
          <p className="text-text-muted font-medium flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            No credit card required to explore
          </p>
        </div>
      </section>
    </div>
  )
}

export default Home
