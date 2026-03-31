#!/usr/bin/env python3
"""批量修复 SCSS 文件中的 color-mix 语法错误"""

import re
import argparse
from pathlib import Path

# 透明度映射表
TRANSPARENCY_MAP = {
    'transparent 10%': (0.9, 0.9),  # (dark_alpha, light_alpha)
    'transparent 20%': (0.8, 0.8),
    'transparent 30%': (0.7, 0.7),
    'transparent 40%': (0.6, 0.6),
    'transparent 50%': (0.5, 0.5),
    'transparent 60%': (0.4, 0.4),
}

def fix_color_mix(content):
    """修复文件中的 color-mix 语法"""

    # 匹配 color-mix(in oklch, oklch(var(--bc)), transparent XX%)
    pattern = r'color-mix\(in oklch, oklch\(var\(--bc\)\),\s*(transparent\s+\d+%)\)'

    def replace_func(match):
        transparency = match.group(1)
        if transparency in TRANSPARENCY_MAP:
            dark_alpha, light_alpha = TRANSPARENCY_MAP[transparency]
            # 生成主题适配的代码
            return f'''color: rgba(255, 255, 255, {dark_alpha}); /* [data-theme="dark"] */
        color: rgba(0, 0, 0, {light_alpha}); /* [data-theme="light"] */'''

    # 第一次替换：简单替换
    content = re.sub(pattern, replace_func, content)

    return content

def process_file(file_path):
    """处理单个文件"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # 检查是否包含需要修复的模式
        if 'color-mix(in oklch, oklch(var(--bc))' not in content:
            return False

        # 修复内容
        fixed_content = fix_color_mix(content)

        # 如果内容有变化，写回文件
        if fixed_content != content:
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(fixed_content)
            print(f"✓ 已修复: {file_path}")
            return True
        else:
            return False

    except Exception as e:
        print(f"✗ 错误: {file_path} - {e}")
        return False

def main():
    """主函数"""
    parser = argparse.ArgumentParser(description='批量修复 SCSS 文件中的 color-mix 语法错误')
    parser.add_argument('path', help='项目根目录路径')
    args = parser.parse_args()

    # 项目根目录
    project_root = Path(args.path)

    if not project_root.exists():
        print(f"错误: 路径不存在: {project_root}")
        return

    # 查找所有 SCSS 文件
    scss_files = list(project_root.rglob("*.scss"))

    print(f"找到 {len(scss_files)} 个 SCSS 文件")
    print("=" * 60)

    fixed_count = 0
    for file_path in scss_files:
        if process_file(file_path):
            fixed_count += 1

    print("=" * 60)
    print(f"总共修复了 {fixed_count} 个文件")

if __name__ == "__main__":
    main()
