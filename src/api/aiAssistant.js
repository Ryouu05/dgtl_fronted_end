/**
 * AI助手管理
 */

import { post, get } from './axios-init.js'

/**
 * 创建A助手
 * @param {Object} data
 */
export const SaveAIAssistant = data => post('/AIAssistant/save', data, 'blob')

/**
 * 获取A助手列表
 */
export const GetAIAssistantList = data => get('/AIAssistant/list', data)
