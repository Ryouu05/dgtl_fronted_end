import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        tailwindcss(),
        react({
            babel: false
        })
    ],
    base: './', // 使用相对路径，适配动态部署路径
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'src')
        }
    },
    server: {
        host: '0.0.0.0', // 允许局域网访问
        port: 5174, // 固定端口号
        // strictPort: true, // 端口被占用时报错而不是自动切换
        fs: {
            strict: false
        },
        proxy: {
            '/digitalhuman2d-api': {
                target: 'http://192.168.0.203:10002',
                changeOrigin: true,
                rewrite: path => path.replace(/^\/digitalhuman2d-api/, '/api/v1'),
                configure: (proxy, options) => {
                    proxy.on('proxyReq', (proxyReq, req) => {
                        console.log(`[vite-proxy] ${req.method} ${req.url} -> ${options.target}${proxyReq.path}`)
                        // 传递真实客户端 IP
                        const clientIP = req.socket.remoteAddress?.replace('::ffff:', '') || ''
                        if (clientIP) {
                            proxyReq.setHeader('X-Forwarded-For', clientIP)
                            proxyReq.setHeader('X-Real-IP', clientIP)
                        }
                    })
                }
            },
            // 知识库API代理
            '/kb': {
                target: 'http://192.168.0.203:10002/api/v1',
                changeOrigin: true,
                rewrite: path => path.replace(/^\/kb/, '/kb'),
                configure: (proxy, options) => {
                    proxy.on('proxyReq', (proxyReq, req) => {
                        console.log(`[vite-proxy-kb] ${req.method} ${req.url} -> ${options.target}${proxyReq.path}`)
                        const clientIP = req.socket.remoteAddress?.replace('::ffff:', '') || ''
                        if (clientIP) {
                            proxyReq.setHeader('X-Forwarded-For', clientIP)
                            proxyReq.setHeader('X-Real-IP', clientIP)
                        }
                    })
                }
            },
            '/upload/application': {
                target: 'http://192.168.0.203:10002',
                changeOrigin: true
            },
            '/upload/background': {
                target: 'http://192.168.0.203:10002',
                changeOrigin: true
            },
            '/upload/voice': {
                target: 'http://192.168.0.203:10002',
                changeOrigin: true
            },
            '/upload/avatar': {
                target: 'http://192.168.0.203:10002',
                changeOrigin: true
            }
        }
    }
});
