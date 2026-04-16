import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: Request) {
  // Use a simple CRON token to avoid external abuse
  const url = new URL(request.url)
  const token = url.searchParams.get('token')
  
  if (token !== process.env.CRON_SECRET_TOKEN && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Use service role for cron jobs to bypass RLS and act on behalf of the system
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const now = new Date()

  // 1. Encontrar todas as atribuições ativas onde next_run_at já passou ou é agora
  const { data: assignments, error: fetchError } = await supabase
    .from('task_assignments')
    .select('*')
    .eq('active', true)
    .neq('recurrence_pattern', 'none')
    .lte('next_run_at', now.toISOString())

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 })
  }

  if (!assignments || assignments.length === 0) {
    return NextResponse.json({ success: true, spawned: 0, message: 'No recurrent tasks pending.' })
  }

  let spawned = 0

  // 2. Para cada um, criar a nova execução
  for (const assign of assignments) {
    // Generate new task_run
    const { error: runError } = await supabase.from('task_runs').insert({
      company_id: assign.company_id,
      assignment_id: assign.id,
      template_id: assign.template_id,
      status: 'pending'
    })

    if (!runError) {
      spawned++
      
      // Update the next_run_at
      const nextDate = new Date()
      // Base the new target off current runtime so if it skipped days it resyncs
      if (assign.recurrence_pattern === 'daily') nextDate.setDate(nextDate.getDate() + 1)
      if (assign.recurrence_pattern === 'weekly') nextDate.setDate(nextDate.getDate() + 7)
      if (assign.recurrence_pattern === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1)

      await supabase.from('task_assignments').update({
        last_run_at: now.toISOString(),
        next_run_at: nextDate.toISOString()
      }).eq('id', assign.id)
    }
  }

  // -------------------------------------------------------------
  // FASE 2: GAMIFICATION & SCORING (Scoring V2)
  // Calcula scores diários/mensais e salva em performance_scores
  // -------------------------------------------------------------
  const { data: runs } = await supabase
    .from('task_runs')
    .select(`
      id, executed_by, status, score, completed_at,
      task_assignments ( deadline, assigned_sector_id ),
      task_run_items ( score_earned ),
      checklist_templates ( checklist_template_items ( max_score ) )
    `)
    .in('status', ['completed', 'approved'])
    .gte('completed_at', new Date(now.getFullYear(), now.getMonth(), 1).toISOString()) // Mês atual
    
  if (runs && runs.length > 0) {
     const userStats: Record<string, { total: number, onTime: number, qualityEarned: number, qualityMax: number, sectorId: string }> = {}
     const sectorTotals: Record<string, { totalExec: number, userCount: Set<string> }> = {}

     for (const r of runs) {
        if (!r.executed_by) continue
        const uid = r.executed_by
        const assignmentObj: any = r.task_assignments
        const sid = assignmentObj?.assigned_sector_id || 'unassigned'

        if (!userStats[uid]) userStats[uid] = { total: 0, onTime: 0, qualityEarned: 0, qualityMax: 0, sectorId: sid }
        if (!sectorTotals[sid]) sectorTotals[sid] = { totalExec: 0, userCount: new Set() }

        userStats[uid].total++
        sectorTotals[sid].totalExec++
        sectorTotals[sid].userCount.add(uid)

        // Quality (Score Earned / Max Score)
        const earned = r.task_run_items?.reduce((acc: number, item: any) => acc + (item.score_earned || 0), 0) || 0
        const templObj: any = r.checklist_templates
        const max = templObj?.checklist_template_items?.reduce((acc: number, item: any) => acc + (item.max_score || 0), 0) || 1
        userStats[uid].qualityEarned += earned
        userStats[uid].qualityMax += max

        // SLA
        if (assignmentObj?.deadline) {
           if (new Date(r.completed_at!) <= new Date(assignmentObj.deadline)) {
              userStats[uid].onTime++
           }
        } else {
           // Se não tem deadline estrita, assume onTime
           userStats[uid].onTime++
        }
     }

     const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
     const upserts = []

     for (const [uid, stats] of Object.entries(userStats)) {
        // Math
        const qScore = Math.min(stats.qualityEarned / (stats.qualityMax || 1), 1)
        const sScore = stats.total > 0 ? (stats.onTime / stats.total) : 0
        
        // Volume Z-Score Logic (simplified peak normalization)
        let vScore = 0.5 // Default average
        const sTotal = sectorTotals[stats.sectorId]
        if (sTotal && sTotal.userCount.size > 0) {
           const sectorAvg = sTotal.totalExec / sTotal.userCount.size
           if (sectorAvg > 0) {
              const ratio = stats.total / sectorAvg
              vScore = Math.min(ratio * 0.5, 1) // Se fizer dobro da media = 1.0
           }
        }

        // Final Score (0 - 1000)
        // 50% Quality, 30% SLA, 20% Volume
        const finalPts = Math.round((qScore * 500) + (sScore * 300) + (vScore * 200))

        const cmpId = (runs[0] as any).company_id
        upserts.push({
           company_id: cmpId, // approximation for bulk mapping
           user_id: uid,
           sector_id: stats.sectorId !== 'unassigned' ? stats.sectorId : null,
           eval_date: firstDayOfMonth,
           total_tasks: stats.total,
           completed_tasks: stats.total,
           average_score: qScore * 100,
           quality_score: qScore,
           sla_score: sScore,
           volume_score: vScore,
           final_score: finalPts
        })
     }

     if (upserts.length > 0) {
        // Upsert matching id? We need an id or match fields. Supabase uses ON CONFLICT matching if set in DB.
        // We do a manual delete and re-insert for simplicity since it's a cron.
        for (const up of upserts) {
           await supabase.from('performance_scores')
              .delete()
              .eq('user_id', up.user_id)
              .eq('eval_date', up.eval_date)
           
           // Extracting target company from profile to be 100% strict about multi-tenant
           const pData = await supabase.from('user_profiles').select('company_id').eq('id', up.user_id).single()
           if (pData.data) {
              up.company_id = pData.data.company_id
              await supabase.from('performance_scores').insert(up)
           }
        }
     }
  }

  return NextResponse.json({ success: true, spawned })
}
