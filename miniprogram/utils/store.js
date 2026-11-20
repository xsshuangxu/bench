/**
 * 本地数据层（P0 可直接用；云开发开通后可平滑切到云数据库）
 * 集合结构与需求文档一致，全部存在 Storage 一个 key 下
 */
const { buildSeed } = require('./seed')
const { COLLECTIONS } = require('./constants')

const STORE_KEY = 'zhaoshang_db_v1'

function emptyDb() {
  return {
    merchants: [],
    follows: [],
    partners: [],
    collabs: [],
    events: [],
    incentives: [],
    leads: [],
    templates: [],
    outreaches: [],
    settings: null
  }
}

function readDb() {
  try {
    const raw = wx.getStorageSync(STORE_KEY)
    if (!raw) return null
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (e) {
    console.error('读取本地库失败', e)
    return null
  }
}

function writeDb(db) {
  wx.setStorageSync(STORE_KEY, db)
  return db
}

function ensureDb() {
  let db = readDb()
  if (!db || !db.settings) {
    db = buildSeed()
    writeDb(db)
  }
  return db
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`
}

function list(collection, filterFn) {
  const db = ensureDb()
  const arr = db[collection] || []
  return filterFn ? arr.filter(filterFn) : [...arr]
}

function getById(collection, id) {
  return list(collection).find((x) => x._id === id) || null
}

function add(collection, doc) {
  const db = ensureDb()
  const item = { ...doc, _id: doc._id || uid(collection.replace(/s$/, '')) }
  if (!db[collection]) db[collection] = []
  db[collection].unshift(item)
  writeDb(db)
  return item
}

function update(collection, id, patch) {
  const db = ensureDb()
  const arr = db[collection] || []
  const idx = arr.findIndex((x) => x._id === id)
  if (idx < 0) return null
  arr[idx] = { ...arr[idx], ...patch, _id: id }
  writeDb(db)
  return arr[idx]
}

function remove(collection, id) {
  const db = ensureDb()
  db[collection] = (db[collection] || []).filter((x) => x._id !== id)
  writeDb(db)
  return true
}

function getSettings() {
  const db = ensureDb()
  return { ...db.settings }
}

function saveSettings(patch) {
  const db = ensureDb()
  db.settings = { ...db.settings, ...patch, _id: db.settings._id || 'settings_1' }
  writeDb(db)
  return db.settings
}

/** 重置并重新写入种子数据 */
function resetWithSeed() {
  const db = buildSeed()
  writeDb(db)
  return db
}

module.exports = {
  STORE_KEY,
  COLLECTIONS,
  ensureDb,
  list,
  getById,
  add,
  update,
  remove,
  getSettings,
  saveSettings,
  resetWithSeed,
  uid,
  emptyDb
}
