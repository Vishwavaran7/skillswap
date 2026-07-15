import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/utils/supabase/server'

export async function POST(request: NextRequest) {
  try {
    // Also try server-side session
    const serverSupabase = await createServerClient()
    
    // Get the session to extract the access token
    const { data: { session } } = await serverSupabase.auth.getSession()
    
    if (!session?.access_token) {
      return NextResponse.json({ error: 'Not authenticated. Please log out and sign in again.' }, { status: 401 })
    }

    // Create a Supabase client authenticated as the user
    // This ensures auth.uid() is set correctly for RLS
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      }
    )

    // Verify user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    console.log('[API /api/swaps] auth check:', { 
      userId: user?.id, 
      email: user?.email,
      authError: authError?.message,
    })

    if (authError || !user) {
      return NextResponse.json({ error: 'Session expired. Please log out and sign in again.' }, { status: 401 })
    }

    const body = await request.json()
    const { offeringSkillId, lookingForSkillId, description } = body

    if (!offeringSkillId || !lookingForSkillId) {
      return NextResponse.json({ error: 'Both skills are required' }, { status: 400 })
    }

    if (offeringSkillId === lookingForSkillId) {
      return NextResponse.json({ error: 'Please select two different skills' }, { status: 400 })
    }

    // Ensure profile exists
    const { error: profileError } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        username: user.user_metadata?.username || user.email?.split('@')[0] || 'user',
        full_name: user.user_metadata?.full_name || user.user_metadata?.username || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true }
    )

    if (profileError) {
      console.error('[API /api/swaps] Profile upsert error:', profileError)
    }

    // Insert swap request
    const { error } = await supabase.from('swap_requests').insert({
      user_id: user.id,
      offering_skill_id: offeringSkillId,
      looking_for_skill_id: lookingForSkillId,
      description: description || null,
      status: 'open',
    })

    if (error) {
      console.error('[API /api/swaps] Swap insert error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API /api/swaps] Unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
