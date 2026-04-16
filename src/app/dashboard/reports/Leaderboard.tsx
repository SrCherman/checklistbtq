'use client'

import { Trophy, Medal, Award, TrendingUp } from 'lucide-react'

export function Leaderboard({ scores }: { scores: any[] }) {
  if (!scores || scores.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Ainda não há dados suficientes de performance do último ciclo.
      </div>
    )
  }

  const top3 = scores.slice(0, 3)
  const rest = scores.slice(3)

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 bg-slate-50">
        <h3 className="text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          Ranking de Performance (Top 10)
        </h3>
        <p className="text-sm text-slate-500 mt-1">Classificação baseada em Qualidade, SLAs e Volume do Setor</p>
      </div>

      <div className="p-6">
        <div className="flex flex-col md:flex-row items-end justify-center gap-4 mb-10 mt-6 min-h-[160px]">
          {/* 2nd Place */}
          {top3[1] && (
            <div className="flex flex-col items-center flex-1">
              <div className="bg-slate-200 text-slate-700 h-12 w-12 rounded-full flex items-center justify-center font-bold text-lg mb-2 z-10 shadow-md border-4 border-white">
                <Medal size={24} className="text-slate-500" />
              </div>
              <div className="bg-gradient-to-t from-slate-100 to-white border border-slate-200 w-full rounded-t-lg pt-6 pb-4 px-2 text-center shadow-inner mt-[-20px] h-28">
                 <p className="font-semibold text-slate-800 text-sm truncate">{top3[1].user_profiles?.full_name}</p>
                 <p className="text-2xl font-black text-slate-900 mt-1">{top3[1].final_score} <span className="text-xs font-normal text-slate-500">pts</span></p>
              </div>
            </div>
          )}

          {/* 1st Place */}
          {top3[0] && (
            <div className="flex flex-col items-center flex-1 order-first md:order-none z-20">
              <div className="bg-amber-100 text-amber-600 h-16 w-16 rounded-full flex items-center justify-center font-bold text-xl mb-2 shadow-lg border-4 border-white">
                <Trophy size={32} className="text-amber-500" />
              </div>
              <div className="bg-gradient-to-t from-amber-50 to-white border border-amber-200 w-full rounded-t-lg pt-8 pb-4 px-2 text-center shadow-inner mt-[-24px] h-36">
                 <p className="font-bold text-amber-900 text-sm truncate">{top3[0].user_profiles?.full_name}</p>
                 <p className="text-3xl font-black text-amber-600 mt-1">{top3[0].final_score} <span className="text-xs font-normal text-amber-400">pts</span></p>
              </div>
            </div>
          )}

          {/* 3rd Place */}
          {top3[2] && (
            <div className="flex flex-col items-center flex-1">
              <div className="bg-orange-100 text-orange-800 h-12 w-12 rounded-full flex items-center justify-center font-bold text-lg mb-2 z-10 shadow-md border-4 border-white">
                <Award size={24} className="text-orange-600" />
              </div>
              <div className="bg-gradient-to-t from-orange-50 to-white border border-orange-200 w-full rounded-t-lg pt-6 pb-4 px-2 text-center shadow-inner mt-[-20px] h-24">
                 <p className="font-semibold text-orange-900 text-sm truncate">{top3[2].user_profiles?.full_name}</p>
                 <p className="text-xl font-black text-orange-700 mt-1">{top3[2].final_score} <span className="text-xs font-normal text-orange-400">pts</span></p>
              </div>
            </div>
          )}
        </div>

        {/* Rest of list */}
        {rest.length > 0 && (
          <div className="space-y-2 mt-8">
            {rest.map((r, i) => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                <div className="flex items-center gap-4">
                  <span className="w-6 text-center text-slate-400 font-bold">{i + 4}º</span>
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">
                    {r.user_profiles?.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{r.user_profiles?.full_name}</p>
                    <p className="text-xs text-slate-500">{Math.round(r.quality_score * 100)}% de Qualidade</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{r.final_score} pts</span>
                  <TrendingUp className="text-emerald-500 h-4 w-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
