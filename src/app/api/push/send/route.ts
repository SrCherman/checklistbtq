import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

interface PushPayload {
  title: string
  body: string
  url?: string
  tag?: string
  requireInteraction?: boolean
  // Target — at least one must be provided
  userId?: string        // Send to specific user
  userIds?: string[]     // Send to multiple users
  companyId?: string     // Send to all in company
}

export async function POST(request: Request) {
  try {
    // Auth check — only service role or authenticated admin/gestor
    const authHeader = request.headers.get('authorization')
    const url = new URL(request.url)
    const token = url.searchParams.get('token')

    // Accept either CRON token or service role key
    const isAuthorized = 
      token === process.env.CRON_SECRET_TOKEN ||
      authHeader === `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`

    if (!isAuthorized && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload: PushPayload = await request.json()

    if (!payload.title || !payload.body) {
      return NextResponse.json({ error: 'title and body required' }, { status: 400 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Build query to find subscriptions
    let query = supabase.from('push_subscriptions').select('*')

    if (payload.userId) {
      query = query.eq('user_id', payload.userId)
    } else if (payload.userIds && payload.userIds.length > 0) {
      query = query.in('user_id', payload.userIds)
    } else if (payload.companyId) {
      // Get all user IDs in company, then their subscriptions
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('company_id', payload.companyId)

      if (!profiles || profiles.length === 0) {
        return NextResponse.json({ success: true, sent: 0 })
      }

      query = query.in('user_id', profiles.map(p => p.id))
    } else {
      return NextResponse.json({ error: 'Must specify userId, userIds, or companyId' }, { status: 400 })
    }

    const { data: subscriptions, error: subError } = await query

    if (subError) {
      return NextResponse.json({ error: subError.message }, { status: 500 })
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ success: true, sent: 0, message: 'No subscriptions found' })
    }

    // Send push notifications using Web Push protocol
    const notifPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/dashboard/tasks',
      tag: payload.tag || 'btq-task',
      requireInteraction: payload.requireInteraction || false,
    })

    let sent = 0
    let failed = 0
    const staleEndpoints: string[] = []

    for (const sub of subscriptions) {
      try {
        const pushResult = await sendWebPush(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth }
          },
          notifPayload
        )

        if (pushResult.success) {
          sent++
        } else if (pushResult.gone) {
          // Subscription expired — mark for cleanup
          staleEndpoints.push(sub.endpoint)
          failed++
        } else {
          failed++
        }
      } catch (err) {
        console.error('Push send error:', err)
        failed++
      }
    }

    // Clean up stale subscriptions
    if (staleEndpoints.length > 0) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', staleEndpoints)
    }

    return NextResponse.json({ success: true, sent, failed, cleaned: staleEndpoints.length })
  } catch (err: any) {
    console.error('Push send error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// Web Push implementation using the Web Push protocol directly
// This avoids the need for the 'web-push' npm package on the server
async function sendWebPush(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string
): Promise<{ success: boolean; gone?: boolean }> {
  // We use the web-push library on the server side
  // Dynamic import to avoid issues in edge runtime
  const webPush = await import('web-push')
  
  webPush.setVapidDetails(
    'mailto:admin@checkflow.com',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  )

  try {
    await webPush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: subscription.keys
      },
      payload
    )
    return { success: true }
  } catch (err: any) {
    if (err.statusCode === 404 || err.statusCode === 410) {
      // Subscription expired or unsubscribed
      return { success: false, gone: true }
    }
    console.error(`Push failed for ${subscription.endpoint}:`, err.statusCode, err.body)
    return { success: false }
  }
}
