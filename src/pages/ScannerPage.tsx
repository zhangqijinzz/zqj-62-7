import { useState, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Camera,
  Upload,
  Archive,
  Sparkles,
  X,
  Save,
  Edit3,
  Check,
  Plus,
  RotateCcw,
  User,
  Bot,
  Trash2,
  MapPin,
} from 'lucide-react'
import PageWrapper from '@/components/PageWrapper'
import Tape from '@/components/Tape'
import { useAppStore } from '@/store/useAppStore'
import { streetElements } from '@/data/streetElements'
import type { StreetArchive, StreetCategory, ArchiveElement } from '@/types'

const categoryColors: Record<StreetCategory, string> = {
  '招牌': 'bg-neon-orange',
  '涂鸦': 'bg-neon-pink',
  '小广告': 'bg-electric-teal',
  '方言标语': 'bg-alley-green text-white',
  '其他': 'bg-earth-brown text-white',
}

const categoryOptions: StreetCategory[] = ['招牌', '涂鸦', '小广告', '方言标语', '其他']

const sampleImages = [
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=colorful%20neon%20street%20signs%20in%20a%20narrow%20Chinese%20urban%20village%20alley%20at%20night%20with%20graffiti&image_size=square',
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=old%20Chinese%20street%20shop%20front%20with%20handwritten%20signs%20warm%20evening%20light&image_size=square',
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=urban%20village%20alley%20wall%20covered%20in%20colorful%20graffiti%20art%20and%20stickers&image_size=square',
]

const generateId = () => `el-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export default function ScannerPage() {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<StreetArchive | null>(null)
  const [originalResult, setOriginalResult] = useState<StreetArchive | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [showSaved, setShowSaved] = useState(false)
  const [editingCategory, setEditingCategory] = useState<StreetCategory>('招牌')
  const [editingTitle, setEditingTitle] = useState('')
  const [editingStory, setEditingStory] = useState('')
  const [pendingAnnotation, setPendingAnnotation] = useState<{ x: number; y: number } | null>(null)
  const [newAnnotationLabel, setNewAnnotationLabel] = useState('')
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const addArchive = useAppStore((state) => state.addArchive)
  const archives = useAppStore((state) => state.archives)

  const hasChanges = useMemo(() => {
    if (!scanResult || !originalResult) return false
    return (
      scanResult.category !== originalResult.category ||
      scanResult.title !== originalResult.title ||
      scanResult.story !== originalResult.story ||
      JSON.stringify(scanResult.elements) !== JSON.stringify(originalResult.elements) ||
      scanResult.elements.some((e) => e.source === 'manual')
    )
  }, [scanResult, originalResult])

  const handleImageSelect = useCallback((url: string) => {
    setImageUrl(url)
    setScanResult(null)
    setOriginalResult(null)
    setIsEditMode(false)
    setIsScanning(true)

    setTimeout(() => {
      const randomElement = streetElements[Math.floor(Math.random() * streetElements.length)]
      const elements: ArchiveElement[] = [
        { id: generateId(), label: '主招牌', x: 20 + Math.random() * 30, y: 20 + Math.random() * 20, source: 'ai' },
        { id: generateId(), label: '涂鸦标记', x: 50 + Math.random() * 20, y: 40 + Math.random() * 20, source: 'ai' },
        { id: generateId(), label: '小字标语', x: 10 + Math.random() * 20, y: 60 + Math.random() * 20, source: 'ai' },
      ]

      const result: StreetArchive = {
        id: `archive-${Date.now()}`,
        imageUrl: url,
        title: randomElement.templateTitle,
        category: randomElement.category,
        story: randomElement.templateStory,
        elements,
        source: 'ai',
        proofread: false,
        hasManualElements: false,
        createdAt: Date.now(),
      }

      setScanResult(result)
      setOriginalResult(JSON.parse(JSON.stringify(result)))
      setEditingCategory(result.category)
      setEditingTitle(result.title)
      setEditingStory(result.story)
      setIsScanning(false)
    }, 2500)
  }, [])

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        handleImageSelect(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }, [handleImageSelect])

  const enterEditMode = useCallback(() => {
    if (scanResult) {
      setEditingCategory(scanResult.category)
      setEditingTitle(scanResult.title)
      setEditingStory(scanResult.story)
      setIsEditMode(true)
    }
  }, [scanResult])

  const handleImageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isEditMode || !imageContainerRef.current) return
      const rect = imageContainerRef.current.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100
      setPendingAnnotation({ x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)) })
      setNewAnnotationLabel('')
    },
    [isEditMode],
  )

  const confirmAddAnnotation = useCallback(() => {
    if (!pendingAnnotation || !newAnnotationLabel.trim() || !scanResult) return
    const newEl: ArchiveElement = {
      id: generateId(),
      label: newAnnotationLabel.trim(),
      x: pendingAnnotation.x,
      y: pendingAnnotation.y,
      source: 'manual',
    }
    setScanResult({
      ...scanResult,
      elements: [...scanResult.elements, newEl],
      hasManualElements: true,
    })
    setPendingAnnotation(null)
    setNewAnnotationLabel('')
  }, [pendingAnnotation, newAnnotationLabel, scanResult])

  const cancelAddAnnotation = useCallback(() => {
    setPendingAnnotation(null)
    setNewAnnotationLabel('')
  }, [])

  const removeElement = useCallback(
    (elementId: string) => {
      if (!scanResult) return
      const newElements = scanResult.elements.filter((e) => e.id !== elementId)
      const hasManual = newElements.some((e) => e.source === 'manual')
      setScanResult({ ...scanResult, elements: newElements, hasManualElements: hasManual })
    },
    [scanResult],
  )

  const applyEdits = useCallback(() => {
    if (!scanResult) return
    setScanResult({
      ...scanResult,
      category: editingCategory,
      title: editingTitle.trim() || scanResult.title,
      story: editingStory.trim() || scanResult.story,
    })
  }, [scanResult, editingCategory, editingTitle, editingStory])

  const handleSave = useCallback(() => {
    if (!scanResult) return
    applyEdits()
    const isProofread = hasChanges || isEditMode
    const hasManual = scanResult.elements.some((e) => e.source === 'manual')
    const finalResult: StreetArchive = {
      ...scanResult,
      category: editingCategory,
      title: editingTitle.trim() || scanResult.title,
      story: editingStory.trim() || scanResult.story,
      proofread: isProofread,
      hasManualElements: hasManual,
      source: isProofread ? (originalResult && !hasManual && originalResult.source === 'ai' ? 'ai' : 'manual') : 'ai',
      proofreadAt: isProofread ? Date.now() : undefined,
    }
    addArchive(finalResult)
    setShowSaved(true)
    setIsEditMode(false)
    setTimeout(() => setShowSaved(false), 2000)
  }, [scanResult, applyEdits, hasChanges, isEditMode, editingCategory, editingTitle, editingStory, originalResult, addArchive])

  const handleDiscard = useCallback(() => {
    if (originalResult) {
      setScanResult(JSON.parse(JSON.stringify(originalResult)))
      setEditingCategory(originalResult.category)
      setEditingTitle(originalResult.title)
      setEditingStory(originalResult.story)
    }
    setPendingAnnotation(null)
    setNewAnnotationLabel('')
    setIsEditMode(false)
  }, [originalResult])

  const handleReset = useCallback(() => {
    setImageUrl(null)
    setScanResult(null)
    setOriginalResult(null)
    setIsEditMode(false)
    setIsScanning(false)
    setPendingAnnotation(null)
    setNewAnnotationLabel('')
  }, [])

  return (
    <PageWrapper>
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="handwritten text-4xl md:text-6xl text-ink-black mb-3">
          📸 街区扫描仪
        </h1>
        <p className="text-ink-black/60 max-w-lg mx-auto">
          拍下城中村的街头元素，让它们说出自己的故事
        </p>
        {archives.length > 0 && (
          <Link
            to="/scanner/archive"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-white border-3 border-ink-black font-bold text-ink-black"
            style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
          >
            <Archive size={18} />
            我的档案夹 ({archives.length})
          </Link>
        )}
      </motion.div>

      <AnimatePresence mode="wait">
        {!imageUrl && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <div>
              <motion.div
                className="relative bg-white sticker-border p-8 cursor-pointer hover:bg-neon-orange/5 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                whileHover={{ y: -4, boxShadow: '6px 6px 0 #1A1A1A' }}
                whileTap={{ y: 0, boxShadow: '2px 2px 0 #1A1A1A' }}
              >
                <Tape color="yellow" rotate={-5} width={80} className="top-0 left-6" />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <div className="pt-6 text-center">
                  <motion.div
                    className="inline-flex items-center justify-center w-20 h-20 bg-neon-orange border-3 border-ink-black mb-4"
                    style={{ boxShadow: '4px 4px 0 #1A1A1A' }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    <Upload size={40} className="text-white" />
                  </motion.div>
                  <h3 className="handwritten text-2xl text-ink-black mb-2">上传照片</h3>
                  <p className="text-ink-black/60 text-sm">
                    从相册选择或点击上传一张街头照片
                  </p>
                </div>
              </motion.div>
            </div>

            <div>
              <p className="font-bold text-ink-black mb-3">🎲 或者试试这些示例照片：</p>
              <div className="grid grid-cols-3 gap-3">
                {sampleImages.map((url, index) => (
                  <motion.div
                    key={index}
                    className="relative aspect-square overflow-hidden sticker-border cursor-pointer group"
                    style={{ transform: `rotate(${(index - 1) * 3}deg)` }}
                    onClick={() => handleImageSelect(url)}
                    whileHover={{ rotate: 0, scale: 1.05, zIndex: 10 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <img
                      src={url}
                      alt={`示例 ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-ink-black/0 group-hover:bg-ink-black/20 transition-colors flex items-center justify-center">
                      <Camera className="text-white opacity-0 group-hover:opacity-100 transition-opacity" size={32} />
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {imageUrl && (
          <motion.div
            key="result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8"
          >
            <div className="relative">
              <div className="relative sticker-border overflow-hidden bg-white">
                <Tape color="yellow" rotate={-4} width={70} className="top-0 left-6" />
                <Tape color="pink" rotate={5} width={60} className="top-0 right-6" />

                <div
                  ref={imageContainerRef}
                  className={`relative aspect-square ${isEditMode ? 'cursor-crosshair' : ''}`}
                  onClick={handleImageClick}
                >
                  <img
                    src={imageUrl}
                    alt="扫描的照片"
                    className="w-full h-full object-cover pointer-events-none select-none"
                    draggable={false}
                  />

                  {isEditMode && !isScanning && (
                    <div className="absolute top-2 left-2 bg-neon-pink text-white text-xs font-bold px-2 py-1 border-2 border-ink-black">
                      <MapPin size={12} className="inline mr-1" />
                      点击图片添加标注点
                    </div>
                  )}

                  <AnimatePresence>
                    {isScanning && (
                      <motion.div
                        className="absolute inset-0 bg-electric-teal/10 overflow-hidden"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                        <motion.div
                          className="absolute left-0 right-0 h-1 bg-electric-teal shadow-[0_0_20px_#4ECDC4]"
                          animate={{ top: ['0%', '100%', '0%'] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                        />
                        <motion.div
                          className="absolute inset-0 flex items-center justify-center"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.3 }}
                        >
                          <div className="bg-white border-3 border-ink-black px-6 py-3 flex items-center gap-3"
                            style={{ boxShadow: '4px 4px 0 #1A1A1A' }}>
                            <Sparkles className="animate-spin text-neon-orange" size={24} />
                            <span className="font-bold">正在识别街头元素...</span>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}

                    {scanResult && !isScanning && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                      >
                        {scanResult.elements.map((el, i) => (
                          <motion.div
                            key={el.id}
                            className="absolute"
                            style={{ left: `${el.x}%`, top: `${el.y}%` }}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.5 + i * 0.2, type: 'spring' }}
                          >
                            <motion.div
                              className={`w-8 h-8 rounded-full border-3 border-ink-black flex items-center justify-center font-bold text-sm cursor-pointer relative ${
                                el.source === 'ai'
                                  ? 'bg-neon-pink text-white'
                                  : 'bg-alley-green text-white'
                              }`}
                              whileHover={{ scale: 1.3 }}
                              animate={{ scale: [1, 1.2, 1] }}
                              transition={{ repeat: Infinity, duration: 2, delay: i * 0.3 }}
                              title={el.source === 'ai' ? 'AI识别' : '人工标注'}
                            >
                              {el.source === 'ai' ? (
                                <Bot size={14} />
                              ) : (
                                <User size={14} />
                              )}
                              {isEditMode && (
                                <button
                                  className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full border-2 border-ink-black flex items-center justify-center text-xs hover:bg-red-600 z-10"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    removeElement(el.id)
                                  }}
                                >
                                  <X size={10} />
                                </button>
                              )}
                            </motion.div>
                            <motion.div
                              className={`absolute left-10 top-0 bg-white border-2 border-ink-black px-2 py-1 text-xs font-bold whitespace-nowrap ${
                                el.source === 'manual' ? 'bg-alley-green/10 border-alley-green' : ''
                              }`}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.7 + i * 0.2 }}
                            >
                              {el.source === 'manual' && (
                                <span className="text-alley-green mr-1">✎</span>
                              )}
                              {el.label}
                            </motion.div>
                          </motion.div>
                        ))}

                        {pendingAnnotation && (
                          <motion.div
                            className="absolute"
                            style={{
                              left: `${pendingAnnotation.x}%`,
                              top: `${pendingAnnotation.y}%`,
                            }}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                          >
                            <motion.div
                              className="w-8 h-8 rounded-full bg-alley-green border-3 border-ink-black flex items-center justify-center text-white font-bold text-sm"
                              animate={{ scale: [1, 1.3, 1] }}
                              transition={{ repeat: Infinity, duration: 1 }}
                            >
                              <Plus size={16} />
                            </motion.div>
                            <div className="absolute left-10 top-0 w-48 bg-white border-3 border-ink-black p-2 z-20"
                              style={{ boxShadow: '3px 3px 0 #1A1A1A' }}>
                              <p className="text-xs font-bold text-ink-black mb-1 flex items-center gap-1">
                                <User size={12} className="text-alley-green" />
                                新标注点
                              </p>
                              <input
                                type="text"
                                value={newAnnotationLabel}
                                onChange={(e) => setNewAnnotationLabel(e.target.value)}
                                placeholder="输入标注名称..."
                                className="w-full text-xs border-2 border-ink-black/50 px-2 py-1 mb-2 focus:outline-none focus:border-alley-green"
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                              />
                              <div className="flex gap-1">
                                <button
                                  className="flex-1 text-xs bg-alley-green text-white border-2 border-ink-black px-2 py-1 font-bold disabled:opacity-50"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    confirmAddAnnotation()
                                  }}
                                  disabled={!newAnnotationLabel.trim()}
                                >
                                  <Check size={10} className="inline mr-1" />
                                  添加
                                </button>
                                <button
                                  className="text-xs bg-gray-200 border-2 border-ink-black px-2 py-1 font-bold"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    cancelAddAnnotation()
                                  }}
                                >
                                  <X size={10} />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                <motion.button
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border-3 border-ink-black font-bold text-ink-black"
                  style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
                  onClick={handleReset}
                  whileHover={{ x: -2 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <X size={18} />
                  重新拍摄
                </motion.button>

                {scanResult && !isScanning && (
                  <>
                    {!isEditMode ? (
                      <motion.button
                        className="inline-flex items-center gap-2 px-4 py-2 bg-electric-teal text-white border-3 border-ink-black font-bold"
                        style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
                        onClick={enterEditMode}
                        whileHover={{ x: -2 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <Edit3 size={18} />
                        人工校对
                      </motion.button>
                    ) : (
                      <>
                        <motion.button
                          className="inline-flex items-center gap-2 px-4 py-2 bg-alley-green text-white border-3 border-ink-black font-bold"
                          style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
                          onClick={handleSave}
                          whileHover={{ x: -2 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <Save size={18} />
                          保存校对
                        </motion.button>
                        <motion.button
                          className="inline-flex items-center gap-2 px-4 py-2 bg-earth-brown text-white border-3 border-ink-black font-bold"
                          style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
                          onClick={handleDiscard}
                          whileHover={{ x: -2 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <RotateCcw size={18} />
                          放弃修改
                        </motion.button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            <div>
              <AnimatePresence mode="wait">
                {scanResult && !isScanning && (
                  <motion.div
                    key="archive"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ type: 'spring', stiffness: 100 }}
                  >
                    <div className="relative bg-wall-cream sticker-border p-6">
                      <Tape color="teal" rotate={-3} width={70} className="top-0 left-1/2 -translate-x-1/2" />

                      <div className="pt-4">
                        <div className="flex items-center gap-3 mb-4 flex-wrap">
                          {!isEditMode ? (
                            <span className={`inline-block px-3 py-1 font-bold text-sm border-3 border-ink-black ${categoryColors[scanResult.category]}`}>
                              {scanResult.category}
                            </span>
                          ) : (
                            <select
                              value={editingCategory}
                              onChange={(e) => setEditingCategory(e.target.value as StreetCategory)}
                              className={`px-3 py-1 font-bold text-sm border-3 border-ink-black ${categoryColors[editingCategory]} cursor-pointer focus:outline-none`}
                            >
                              {categoryOptions.map((c) => (
                                <option key={c} value={c} className="bg-white text-ink-black">
                                  {c}
                                </option>
                              ))}
                            </select>
                          )}
                          <span className="text-ink-black/50 text-sm">
                            #{String(scanResult.createdAt).slice(-6)}
                          </span>
                          <div className="flex gap-1 ml-auto">
                            {scanResult.proofread || isEditMode ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-alley-green/20 text-alley-green text-xs font-bold border-2 border-alley-green">
                                <User size={12} />
                                已校对
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-neon-pink/20 text-neon-pink text-xs font-bold border-2 border-neon-pink">
                                <Bot size={12} />
                                AI识别
                              </span>
                            )}
                          </div>
                        </div>

                        {!isEditMode ? (
                          <h3 className="handwritten text-3xl text-ink-black mb-4">
                            {scanResult.title}
                          </h3>
                        ) : (
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            className="w-full handwritten text-3xl text-ink-black mb-4 bg-white border-3 border-ink-black px-3 py-2 focus:outline-none focus:border-electric-teal"
                            placeholder="输入标题..."
                          />
                        )}

                        <div className="bg-white border-3 border-ink-black p-4 mb-4">
                          <h4 className="font-bold text-ink-black mb-2 flex items-center gap-2">
                            <Sparkles size={16} className="text-neon-orange" />
                            故事解读
                            {isEditMode && (
                              <span className="text-xs font-normal text-ink-black/50">
                                (可编辑)
                              </span>
                            )}
                          </h4>
                          {!isEditMode ? (
                            <motion.p
                              className="text-ink-black/80 leading-relaxed text-sm whitespace-pre-wrap"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: 0.5 }}
                            >
                              {scanResult.story}
                            </motion.p>
                          ) : (
                            <textarea
                              value={editingStory}
                              onChange={(e) => setEditingStory(e.target.value)}
                              rows={6}
                              className="w-full text-ink-black/80 leading-relaxed text-sm border-2 border-ink-black/30 px-3 py-2 focus:outline-none focus:border-electric-teal resize-y"
                              placeholder="输入故事解读..."
                            />
                          )}
                        </div>

                        <div className="bg-white/50 border-2 border-dashed border-ink-black/30 p-3 mb-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs text-ink-black/50">
                              识别到的元素 ({scanResult.elements.filter(e => e.source === 'ai').length} AI / {scanResult.elements.filter(e => e.source === 'manual').length} 人工)
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {scanResult.elements.map((el, i) => (
                              <span
                                key={el.id}
                                className={`text-xs px-2 py-1 border-2 flex items-center gap-1 ${
                                  el.source === 'ai'
                                    ? 'bg-white border-ink-black/50'
                                    : 'bg-alley-green/10 border-alley-green text-alley-green'
                                }`}
                              >
                                {el.source === 'ai' ? (
                                  <Bot size={10} />
                                ) : (
                                  <User size={10} />
                                )}
                                {i + 1}. {el.label}
                                {isEditMode && (
                                  <button
                                    className="ml-1 text-red-500 hover:text-red-700"
                                    onClick={() => removeElement(el.id)}
                                  >
                                    <Trash2 size={10} />
                                  </button>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>

                        {isEditMode && (
                          <div className="bg-electric-teal/10 border-2 border-electric-teal p-3 mb-4">
                            <p className="text-xs text-ink-black/70 font-bold mb-1">💡 校对提示</p>
                            <ul className="text-xs text-ink-black/60 space-y-1 list-disc list-inside">
                              <li>在分类标签上点击下拉菜单修改分类</li>
                              <li>直接编辑标题和故事解读文本</li>
                              <li>点击图片任意位置添加新的标注点</li>
                              <li>点击标注点右上角的 × 删除标注</li>
                              <li>选择"放弃修改"可恢复AI原始识别结果</li>
                            </ul>
                          </div>
                        )}

                        {!isEditMode && (
                          <AnimatePresence>
                            {showSaved ? (
                              <motion.div
                                className="inline-flex items-center gap-2 px-5 py-3 bg-alley-green text-white font-bold border-3 border-ink-black"
                                style={{ boxShadow: '4px 4px 0 #1A1A1A' }}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                              >
                                ✅ 已保存到档案夹！
                              </motion.div>
                            ) : (
                              <motion.button
                                className="sticker-btn bg-neon-orange text-white inline-flex items-center gap-2"
                                onClick={handleSave}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                              >
                                <Save size={18} />
                                保存到档案夹
                              </motion.button>
                            )}
                          </AnimatePresence>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageWrapper>
  )
}
