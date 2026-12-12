# 易经故事读本

打开 `index.html` 即可离线阅读。部署到静态托管时，复制根目录的三个 HTML 文件以及 `assets/` 和 `stories/` 两个目录，并保留它们的相对位置。

## 更新读本

使用 Python 3.10 或更高版本在项目根目录运行 `python build.py`。构建仅使用标准库。

- `content/classic.json` 保存通行卦序、经文底本链接、上下卦与卦爻辞。经文据维基文库《周易》简体版，以正文为准，省略夹注的异文。上下卦字段依次记录下卦、上卦。卦图与手投匹配都由这一字段生成。
- `content/stories.txt` 按卦序每行一篇，以竖线分隔标题、故事、选句序号、现代解读、讨论题。段落以 ¶ 分隔，序号 0 表示卦辞，1 至 6 表示自下而上的爻辞。
- `assets/art/` 收录六十四幅为本读本生成的场景插画，`content/illustrations.txt` 按相同卦序提供替代文字。

## 验证

在安装了 Python Playwright 和 Chrome 的环境中运行 `python tests/acceptance.py`，检查无脚本连读、目录搜索、键盘操作、不同字号与宽度，以及手投的单爻动、多爻动、全动、撤回和重录。