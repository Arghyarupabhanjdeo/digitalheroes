import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseKey)

async function seed() {
  console.log('🌱 Seeding DIGITAL HEROES with High-Fidelity Assessment Data...')

  // 1. Initial Cleanup (Optional but helpful for a clean assessment)
  // We don't wipe auth.users via client, but we can clear public tables
  await supabase.from('winnings').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('scores').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('draws').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  console.log('🧹 Cleaned up existing public data.')

  // 2. Seed Charities
  const { data: charities } = await supabase.from('charities').upsert([
    { name: 'Global Green Initiative', description: 'Restoring forests and protecting biodiversity across 5 continents.' },
    { name: "Children's Hope Fund", description: 'Providing education and healthcare to underserved communities globally.' },
    { name: 'Clean Water Now', description: 'Building sustainable water systems for villages in drought-prone regions.' },
    { name: 'Animal Rescue Alliance', description: 'Protecting endangered species and their natural habitats.' },
    { name: 'Cancer Research Fund', description: 'Supporting cutting-edge medical research and patient support.' }
  ]).select()
  console.log(`✅ Seeded ${charities?.length} strategic charities.`)

  // 3. Seed Professional Draw History
  const drawHistory = []
  for (let i = 0; i < 5; i++) {
    const numbers = []
    while(numbers.length < 5) {
      const n = Math.floor(Math.random() * 45) + 1
      if(!numbers.includes(n)) numbers.push(n)
    }
    drawHistory.push({
      numbers,
      logic_type: i % 2 === 0 ? 'random' : 'algorithmic',
      prize_pool_total: 1000 + (i * 500),
      status: 'published',
      created_at: new Date(Date.now() - (i * 7 * 24 * 60 * 60 * 1000)).toISOString()
    })
  }
  const { data: seededDraws } = await supabase.from('draws').insert(drawHistory).select()
  console.log(`✅ Seeded ${seededDraws?.length} historical weekly draws.`)

  // 4. Note for User regarding Auth
  console.log('⚠️  Note: Real Auth Users must be created via the Signup page.')
  console.log('🚀 Seeding complete! Platform is now perfectly populated for your assessment.')
}

seed().catch(err => {
  console.error('❌ Seed failed:', err)
  process.exit(1)
})
