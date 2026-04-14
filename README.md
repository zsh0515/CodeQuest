# CodeQuest

一个可编程解谜游戏。编写类 Python 代码控制机器人，穿过迷宫、激活机关、拾取钥匙，从起点走到终点。

## 游戏截图

> 用代码控制机器人闯关，边玩边学编程思维。

## 玩法

- 左侧是游戏地图，右侧是代码编辑器
- 用自定义语言 **MiniPy** 编写脚本控制机器人
- 编写完毕点击 **运行**，机器人按代码逐步执行

## MiniPy 语言

语法风格类似 Python，缩进控制代码块，简洁直观：

```python
# 直线移动
move(right, 3)

# 循环 + 条件
while not is_at("exit"):
    if is_wall(right):
        move(down)
    else:
        move(right)

# 自定义函数
def go_down():
    turn(down)
    move(down, 2)
    turn(right)

go_down()
move(right, 4)
```

### 内置指令

| 指令 | 说明 |
|------|------|
| `move(dir, steps)` | 移动，方向：`up`/`down`/`left`/`right`，步数默认 1 |
| `turn(dir)` | 转向，无参数时顺时针转 90° |
| `grab()` | 拾取脚下物品 |
| `use(item)` | 使用物品（如钥匙开门） |
| `activate(name)` | 激活脚下按钮 |
| `is_wall(dir)` | 检测某方向是否有墙或未激活的门 |
| `is_at(name)` | 检测是否到达指定位置 |
| `has_item(name)` | 检测是否持有某物品 |

## 关卡

共 8 关，逐步引入新概念：

| 关卡 | 名称 | 教学内容 |
|------|------|----------|
| 1 | 初识移动 | `move()` 基础 |
| 2 | 学会转向 | `turn()` + `move()` 组合 |
| 3 | 按钮与门 | `activate()` + 机关机制 |
| 4 | 循环的力量 | `while` + `is_wall()` |
| 5 | 分支决策 | `if/elif/else` 条件判断 |
| 6 | 函数封装 | `def` 自定义函数 |
| 7 | 物品系统 | `grab()` + `use()` 钥匙开门 |
| 8 | 综合挑战 | 函数 + 循环 + 条件 + 物品 |

## 技术亮点

- **自研脚本语言**：完整的编译器管线 — 词法分析 → 语法分析 → AST → 解释执行
- **零依赖**：纯 HTML + CSS + JavaScript，浏览器直接运行
- **Canvas 渲染**：实时可视化机器人移动和机关交互

## 快速开始

双击 `game.html` 即可在浏览器中运行，无需安装任何依赖。

开发模式需要 HTTP 服务器：

```bash
cd CodeQuest
npx serve .
# 浏览器打开 http://localhost:3000
```

## 项目结构

```
CodeQuest/
├── game.html              # 构建产物（双击运行）
├── index.html             # 开发模式入口
├── css/
│   └── style.css          # 样式
├── js/
│   ├── main.js            # 入口，UI 逻辑
│   ├── lang/              # MiniPy 编译器
│   │   ├── lexer.js       # 词法分析器
│   │   ├── parser.js      # 语法分析器（递归下降）
│   │   ├── ast.js         # AST 节点定义
│   │   ├── interpreter.js # 解释器
│   │   └── env.js         # 作用域与环境
│   └── game/              # 游戏引擎
│       ├── engine.js      # 主引擎
│       ├── renderer.js    # Canvas 渲染
│       ├── player.js      # 玩家角色
│       ├── mechanism.js   # 机关系统（门/按钮）
│       └── level.js       # 关卡加载
└── levels/                # 关卡数据（JSON）
    ├── level_01.json
    ├── ...
    └── level_08.json
```

## License

MIT
