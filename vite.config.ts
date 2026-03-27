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
        strictPort: true, // 端口被占用时报错而不是自动切换
        fs: {
            strict: false
        }
    }
});
