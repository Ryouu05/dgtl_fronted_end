const fs = require('fs');
const path = require('path');

// 颜色映射规则
const textColors = {
  'rgba(255, 255, 255, 0.9)': { dark: 'rgba(255, 255, 255, 0.9)', light: 'rgba(0, 0, 0, 0.9)' },
  'rgba(255, 255, 255, 0.8)': { dark: 'rgba(255, 255, 255, 0.8)', light: 'rgba(0, 0, 0, 0.8)' },
  'rgba(255, 255, 255, 0.7)': { dark: 'rgba(255, 255, 255, 0.7)', light: 'rgba(0, 0, 0, 0.7)' },
  'rgba(255, 255, 255, 0.6)': { dark: 'rgba(255, 255, 255, 0.6)', light: 'rgba(0, 0, 0, 0.6)' },
  'rgba(255, 255, 255, 0.55)': { dark: 'rgba(255, 255, 255, 0.55)', light: 'rgba(0, 0, 0, 0.55)' },
  'rgba(255, 255, 255, 0.5)': { dark: 'rgba(255, 255, 255, 0.5)', light: 'rgba(0, 0, 0, 0.5)' },
  'rgba(255, 255, 255, 0.4)': { dark: 'rgba(255, 255, 255, 0.4)', light: 'rgba(0, 0, 0, 0.4)' },
};

const borderColors = {
  'rgba(255, 255, 255, 0.28)': { dark: 'rgba(255, 255, 255, 0.28)', light: 'rgba(0, 0, 0, 0.15)' },
  'rgba(255, 255, 255, 0.2)': { dark: 'rgba(255, 255, 255, 0.2)', light: 'rgba(0, 0, 0, 0.1)' },
  'rgba(255, 255, 255, 0.15)': { dark: 'rgba(255, 255, 255, 0.15)', light: 'rgba(0, 0, 0, 0.08)' },
  'rgba(255, 255, 255, 0.12)': { dark: 'rgba(255, 255, 255, 0.12)', light: 'rgba(0, 0, 0, 0.06)' },
  'rgba(255, 255, 255, 0.1)': { dark: 'rgba(255, 255, 255, 0.1)', light: 'rgba(0, 0, 0, 0.05)' },
  'rgba(255, 255, 255, 0.08)': { dark: 'rgba(255, 255, 255, 0.08)', light: 'rgba(0, 0, 0, 0.04)' },
};

const bgColors = {
  'rgba(255, 255, 255, 0.05)': { dark: 'rgba(255, 255, 255, 0.05)', light: 'rgba(0, 0, 0, 0.03)' },
  'rgba(255, 255, 255, 0.03)': { dark: 'rgba(255, 255, 255, 0.03)', light: 'rgba(0, 0, 0, 0.02)' },
  'rgba(255, 255, 255, 0.1)': { dark: 'rgba(255, 255, 255, 0.1)', light: 'rgba(0, 0, 0, 0.06)' },
};

// 合并所有颜色规则
const allColors = { ...textColors, ...borderColors, ...bgColors };

// 需要跳过的模式
const skipPatterns = [
  /\[data-theme="dark"\]\s*&\s*\{[\s\S]*?\n\s*\}/,  // 已有暗色主题
  /\[data-theme="light"\]\s*&\s*\{[\s\S]*?\n\s*\}/, // 已有亮色主题
  /color:\s*#ffffff/,                               // 品牌色按钮保持白色
];

function hasThemeSelector(context, property) {
  // 检查上下文中是否已有主题选择器
  const beforeContext = context.substring(0, context.indexOf(property));
  return beforeContext.includes('[data-theme="dark"]') || beforeContext.includes('[data-theme="light"]');
}

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // 遍历所有需要替换的颜色
  for (const [oldColor, variants] of Object.entries(allColors)) {
    const regex = new RegExp(oldColor.replace(/[()]/g, '\$&'), 'g');
    
    // 找到所有匹配
    content = content.replace(regex, (match, offset) => {
      // 获取上下文
      const contextStart = Math.max(0, offset - 500);
      const contextEnd = Math.min(content.length, offset + 500);
      const context = content.substring(contextStart, contextEnd);
      
      // 检查是否在品牌色按钮上
      if (context.includes('background: #605DFF') || context.includes('background-color: #605DFF')) {
        return match; // 跳过品牌色按钮
      }
      
      // 检查是否已有主题选择器
      if (hasThemeSelector(context, match)) {
        return match; // 跳过已有适配的
      }
      
      modified = true;
      // 返回带主题适配的版本
      return `{{THEME_COLOR:${oldColor}}}`;
    });
  }
  
  // 替换占位符为实际的主题选择器
  for (const [oldColor, variants] of Object.entries(allColors)) {
    const placeholder = `{{THEME_COLOR:${oldColor}}}`;
    content = content.split(placeholder).join(`\n    // 暗色模式\n    [data-theme="dark"] & {\n      color: ${variants.dark};\n    }\n\n    // 亮色模式\n    [data-theme="light"] & {\n      color: ${variants.light};\n    }`);
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Fixed: ${filePath}`);
  }
  
  return modified;
}

// 处理所有SCSS文件
function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      processDirectory(filePath);
    } else if (file.endsWith('.scss')) {
      fixFile(filePath);
    }
  }
}

// 开始处理
console.log('开始修复主题颜色...');
processDirectory('./src');
console.log('修复完成!');
