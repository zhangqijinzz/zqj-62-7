import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowLeft, Trash2, Bot, User, BarChart3, Filter } from 'lucide-react'
import PageWrapper from '@/components/PageWrapper'
import Tape from '@/components/Tape'
import { useAppStore } from '@/store/useAppStore'
import type { StreetCategory, SourceType } from '@/types'

const categoryColors: Record<StreetCategory, string> = {
  '招牌': 'bg-neon-orange',
  '涂鸦': 'bg-neon-pink',
  '小广告': 'bg-electric-teal',
  '方言标语': 'bg-alley-green text-white',
  '其他': 'bg-earth-brown text-white',
}

const categoryOptions: (StreetCategory | '全部')[] = ['全部', '招牌', '涂鸦', '小广告', '方言标语', '其他']
const sourceOptions: (SourceType | 'all')[] = ['all', 'ai', 'manual']

export default function ArchivePage() {
  const archives = useAppStore((state) => state.archives)
  const removeArchive = useAppStore((state) => state.removeArchive)
  const [categoryFilter, setCategoryFilter] = useState<StreetCategory | '全部'>('全部')
  const [sourceFilter, setSourceFilter] = useState<SourceType | 'all'>('all')

  const stats = useMemo(() => {
    const total = archives.length
    const aiCount = archives.filter((a) => a.source === 'ai' && !a.proofread).length
    const proofreadCount = archives.filter((a) => a.proofread).length
    const withManualCount = archives.filter((a) => a.hasManualElements).length

    const aiElements = archives.reduce(
      (sum, a) => sum + a.elements.filter((e) => e.source === 'ai').length,
      0,
    )
    const manualElements = archives.reduce(
      (sum, a) => sum + a.elements.filter((e) => e.source === 'manual').length,
      0,
    )
    const totalElements = aiElements + manualElements

    const categoryStats: Record<StreetCategory, { total: number; ai: number; manual: number }> = {
      '招牌': { total: 0, ai: 0, manual: 0 },
      '涂鸦': { total: 0, ai: 0, manual: 0 },
      '小广告': { total: 0, ai: 0, manual: 0 },
      '方言标语': { total: 0, ai: 0, manual: 0 },
      '其他': { total: 0, ai: 0, manual: 0 },
    }
    archives.forEach((a) => {
      categoryStats[a.category].total++
      if (a.proofread || a.source === 'manual') {
        categoryStats[a.category].manual++
      } else {
        categoryStats[a.category].ai++
      }
    })

    return {
      total,
      aiCount,
      proofreadCount,
      withManualCount,
      aiElements,
      manualElements,
      totalElements,
      categoryStats,
    }
  }, [archives])

  const filteredArchives = useMemo(() => {
    return archives.filter((a) => {
      if (categoryFilter !== '全部' && a.category !== categoryFilter) return false
      if (sourceFilter === 'ai' && (a.proofread || a.source !== 'ai')) return false
      if (sourceFilter === 'manual' && !a.proofread && a.source !== 'manual') return false
      return true
    })
  }, [archives, categoryFilter, sourceFilter])

  return (
    <PageWrapper>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <Link
          to="/scanner"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border-3 border-ink-black font-bold text-ink-black"
          style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
        >
          <ArrowLeft size={18} />
          返回扫描仪
        </Link>
        <h1 className="handwritten text-3xl md:text-4xl text-ink-black">
          📁 我的街头档案 ({archives.length})
        </h1>
        <div className="w-[140px]" />
      </div>

      {archives.length > 0 && (
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="bg-white sticker-border p-6 relative">
            <Tape color="pink" rotate={-4} width={70} className="top-0 left-8" />
            <div className="pt-2">
              <h3 className="font-bold text-ink-black mb-4 flex items-center gap-2">
                <BarChart3 size={20} className="text-neon-orange" />
                数据统计概览
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-wall-cream border-3 border-ink-black p-4 text-center">
                  <div className="text-3xl font-bold text-ink-black">{stats.total}</div>
                  <div className="text-sm text-ink-black/60 mt-1">档案总数</div>
                </div>
                <div className="bg-neon-pink/10 border-3 border-neon-pink p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Bot size={20} className="text-neon-pink" />
                    <span className="text-3xl font-bold text-neon-pink">{stats.aiCount}</span>
                  </div>
                  <div className="text-sm text-ink-black/60 mt-1">纯AI识别</div>
                </div>
                <div className="bg-alley-green/10 border-3 border-alley-green p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <User size={20} className="text-alley-green" />
                    <span className="text-3xl font-bold text-alley-green">{stats.proofreadCount}</span>
                  </div>
                  <div className="text-sm text-ink-black/60 mt-1">已校对</div>
                </div>
                <div className="bg-electric-teal/10 border-3 border-electric-teal p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-3xl font-bold text-electric-teal">
                      {stats.aiElements}
                    </span>
                    <span className="text-ink-black/40">/</span>
                    <span className="text-3xl font-bold text-alley-green">
                      {stats.manualElements}
                    </span>
                  </div>
                  <div className="text-sm text-ink-black/60 mt-1">
                    AI标注 <span className="text-electric-teal">元素</span> / 人工标注
                  </div>
                </div>
              </div>

              <div className="bg-wall-cream/50 border-2 border-dashed border-ink-black/30 p-4">
                <h4 className="font-bold text-ink-black text-sm mb-3">📊 各分类分布（AI / 人工校对）</h4>
                <div className="space-y-2">
                  {(Object.keys(stats.categoryStats) as StreetCategory[]).map((cat) => {
                    const s = stats.categoryStats[cat]
                    const catTotal = s.ai + s.manual
                    if (catTotal === 0) {
                      return (
                        <div key={cat} className="flex items-center gap-3 opacity-40">
                          <span className={`inline-block w-16 px-2 py-0.5 text-xs font-bold border-2 border-ink-black text-center ${categoryColors[cat]}`}>
                            {cat}
                          </span>
                          <div className="flex-1 h-6 bg-ink-black/10 border-2 border-ink-black/20" />
                          <span className="text-xs text-ink-black/40 w-20 text-right">暂无数据</span>
                        </div>
                      )
                    }
                    const aiPct = (s.ai / catTotal) * 100
                    return (
                      <div key={cat} className="flex items-center gap-3">
                        <span className={`inline-block w-16 px-2 py-0.5 text-xs font-bold border-2 border-ink-black text-center ${categoryColors[cat]}`}>
                          {cat}
                        </span>
                        <div className="flex-1 h-6 border-2 border-ink-black overflow-hidden flex bg-alley-green/30">
                          <div
                            className="h-full bg-neon-pink/70 transition-all duration-500"
                            style={{ width: `${aiPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold w-24 text-right">
                          <Bot size={10} className="inline text-neon-pink mr-0.5" />
                          {s.ai}
                          <span className="mx-1 text-ink-black/30">|</span>
                          <User size={10} className="inline text-alley-green mr-0.5" />
                          {s.manual}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 bg-white sticker-border p-4 flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <Filter size={18} className="text-electric-teal" />
              <span className="font-bold text-ink-black text-sm">筛选：</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-ink-black/60">分类:</span>
              {categoryOptions.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`text-xs px-3 py-1 border-2 border-ink-black font-bold transition-all ${
                    categoryFilter === cat
                      ? 'bg-ink-black text-white'
                      : 'bg-white text-ink-black hover:bg-ink-black/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-ink-black/60">来源:</span>
              {sourceOptions.map((src) => (
                <button
                  key={src}
                  onClick={() => setSourceFilter(src)}
                  className={`text-xs px-3 py-1 border-2 font-bold transition-all flex items-center gap-1 ${
                    sourceFilter === src
                      ? src === 'all'
                        ? 'bg-ink-black text-white border-ink-black'
                        : src === 'ai'
                        ? 'bg-neon-pink text-white border-neon-pink'
                        : 'bg-alley-green text-white border-alley-green'
                      : 'bg-white text-ink-black border-ink-black hover:bg-ink-black/10'
                  }`}
                >
                  {src === 'all' ? '全部' : src === 'ai' ? (
                    <><Bot size={12} /> AI识别</>
                  ) : (
                    <><User size={12} /> 人工校对</>
                  )}
                </button>
              ))}
            </div>
            {(categoryFilter !== '全部' || sourceFilter !== 'all') && (
              <button
                onClick={() => {
                  setCategoryFilter('全部')
                  setSourceFilter('all')
                }}
                className="ml-auto text-xs px-3 py-1 border-2 border-ink-black bg-earth-brown/10 font-bold hover:bg-earth-brown/20 transition-colors"
              >
                清除筛选
              </button>
            )}
          </div>
        </motion.div>
      )}

      {filteredArchives.length === 0 ? (
        <motion.div
          className="text-center py-20 bg-white sticker-border"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="text-6xl mb-4">
            {archives.length === 0 ? '📭' : '🔍'}
          </div>
          <h3 className="handwritten text-2xl text-ink-black mb-2">
            {archives.length === 0 ? '档案夹是空的' : '没有匹配的档案'}
          </h3>
          <p className="text-ink-black/60 mb-6">
            {archives.length === 0
              ? '快去扫描一些街头元素吧！'
              : '试试调整筛选条件'}
          </p>
          {archives.length === 0 && (
            <Link
              to="/scanner"
              className="sticker-btn bg-neon-orange text-white inline-flex items-center"
            >
              📸 去扫描
            </Link>
          )}
        </motion.div>
      ) : (
        <>
          <div className="text-sm text-ink-black/50 mb-4">
            显示 <span className="font-bold text-ink-black">{filteredArchives.length}</span> /{' '}
            {archives.length} 条档案
            {stats.totalElements > 0 && (
              <span className="ml-4">
                · 共 <Bot size={12} className="inline text-neon-pink" />{' '}
                {stats.aiElements} AI元素 / <User size={12} className="inline text-alley-green" />{' '}
                {stats.manualElements} 人工元素
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArchives.map((archive, index) => {
              const isPureAI = !archive.proofread && archive.source === 'ai'
              const hasManual = archive.hasManualElements
              return (
                <motion.div
                  key={archive.id}
                  className="relative bg-white sticker-border overflow-hidden group"
                  style={{ transform: `rotate(${(index % 3 - 1) * 2}deg)` }}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, type: 'spring' }}
                  whileHover={{ rotate: 0, y: -4, boxShadow: '8px 8px 0 #1A1A1A' }}
                >
                  <Tape
                    color={isPureAI ? 'pink' : hasManual ? 'teal' : 'yellow'}
                    rotate={-4}
                    width={60}
                    className="top-0 left-4"
                  />

                  <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
                    {isPureAI ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-neon-pink text-white text-xs font-bold border-2 border-ink-black"
                        title="纯AI识别，未经过人工校对">
                        <Bot size={12} />
                        AI识别
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-alley-green text-white text-xs font-bold border-2 border-ink-black"
                        title={hasManual ? '包含人工标注元素' : '已人工校对'}>
                        <User size={12} />
                        {hasManual ? '人工标注' : '已校对'}
                      </span>
                    )}
                    {archive.proofread && archive.proofreadAt && (
                      <span className="inline-flex items-center px-2 py-0.5 bg-white/90 text-ink-black/70 text-[10px] font-bold border-2 border-ink-black/50">
                        {new Date(archive.proofreadAt).toLocaleDateString('zh-CN')}
                      </span>
                    )}
                  </div>

                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={archive.imageUrl}
                      alt={archive.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <span className={`inline-block px-2 py-1 text-xs font-bold border-2 border-ink-black ${categoryColors[archive.category]}`}>
                        {archive.category}
                      </span>
                    </div>
                    <motion.button
                      className="absolute bottom-2 right-2 p-2 bg-neon-pink text-white border-2 border-ink-black opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ boxShadow: '2px 2px 0 #1A1A1A' }}
                      onClick={() => removeArchive(archive.id)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Trash2 size={16} />
                    </motion.button>

                    <div className="absolute bottom-2 left-2 flex gap-1">
                      {archive.elements.filter(e => e.source === 'ai').length > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-white/90 text-neon-pink text-[10px] font-bold border border-ink-black/50">
                          <Bot size={9} />
                          {archive.elements.filter(e => e.source === 'ai').length}
                        </span>
                      )}
                      {archive.elements.filter(e => e.source === 'manual').length > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-white/90 text-alley-green text-[10px] font-bold border border-ink-black/50">
                          <User size={9} />
                          {archive.elements.filter(e => e.source === 'manual').length}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="handwritten text-xl text-ink-black leading-tight">
                        {archive.title}
                      </h3>
                      {hasManual && (
                        <span className="shrink-0 text-alley-green text-lg" title="包含人工补充标注">
                          ✎
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-ink-black/70 line-clamp-3 leading-relaxed">
                      {archive.story}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-xs text-ink-black/40">
                        {new Date(archive.createdAt).toLocaleDateString('zh-CN')}
                      </p>
                      {archive.elements.length > 0 && (
                        <p className="text-xs text-ink-black/40">
                          {archive.elements.length} 个标注点
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </>
      )}
    </PageWrapper>
  )
}
