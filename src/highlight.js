/**
 * 代码块的语法着色。
 *
 * 不追求 AST 级别的正确，只求"看起来像 Typora"：关键字、字符串、注释、数字、
 * 函数名、变量各一种颜色；认得出的语言配一套关键字表，认不出的语言也至少把
 * 字符串、注释、数字画出来。
 *
 * 对外只有一个纯函数 highlightLine()：给一行代码，返回 token 区间和下一行的
 * 块注释状态。markdown.js 那边再把 token 翻译成 CodeMirror 的 Decoration。
 */

const words = (s) => new Set(s.split(/\s+/).filter(Boolean))

/** 语言配置：kw 关键字，lit 字面量，line 行注释，block 块注释，quotes 引号，vars 是否认 $变量 */
function lang(cfg) {
  return {
    kw: words(cfg.kw || ""),
    lit: words(cfg.lit || ""),
    line: cfg.line || [],
    block: cfg.block || [],
    quotes: cfg.quotes || ['"', "'"],
    vars: !!cfg.vars,
    mode: cfg.mode || "code",
    ci: !!cfg.ci
  }
}

const JS_KW =
  "break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while with yield async await of static get set"

const LANGS = {
  javascript: lang({
    kw: JS_KW,
    lit: "true false null undefined NaN Infinity",
    line: ["//"],
    block: [["/*", "*/"]],
    quotes: ['"', "'", "`"]
  }),
  typescript: lang({
    kw:
      JS_KW +
      " interface type enum implements namespace declare readonly abstract as any unknown never number string boolean object symbol bigint keyof infer is asserts satisfies",
    lit: "true false null undefined NaN Infinity",
    line: ["//"],
    block: [["/*", "*/"]],
    quotes: ['"', "'", "`"]
  }),
  php: lang({
    kw:
      "abstract and array as break callable case catch class clone const continue declare default die do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile eval exit extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield",
    lit: "true false null",
    line: ["//", "#"],
    block: [["/*", "*/"]],
    vars: true
  }),
  python: lang({
    kw:
      "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield",
    lit: "True False None self cls",
    line: ["#"],
    quotes: ['"', "'"]
  }),
  go: lang({
    kw:
      "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var",
    lit: "true false nil iota",
    line: ["//"],
    block: [["/*", "*/"]],
    quotes: ['"', "'", "`"]
  }),
  rust: lang({
    kw:
      "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while",
    lit: "true false None Some Ok Err",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  java: lang({
    kw:
      "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record",
    lit: "true false null",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  c: lang({
    kw:
      "auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while",
    lit: "true false NULL",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  cpp: lang({
    kw:
      "auto break case char class const constexpr continue default delete do double else enum explicit export extern false float for friend goto if inline int long mutable namespace new nullptr operator override private protected public return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while",
    lit: "true false nullptr NULL",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  csharp: lang({
    kw:
      "abstract as base break case catch char class const continue decimal default delegate do double else enum event explicit extern finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while async await",
    lit: "true false null",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  swift: lang({
    kw:
      "associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol public rethrows static struct subscript typealias var break case continue default defer do else fallthrough for guard if in repeat return switch where while",
    lit: "true false nil",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  kotlin: lang({
    kw:
      "as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while by catch constructor delegate dynamic field file finally get import init param property receiver set setparam where",
    lit: "true false null",
    line: ["//"],
    block: [["/*", "*/"]]
  }),
  ruby: lang({
    kw:
      "BEGIN END alias and begin break case class def defined do else elsif end ensure false for if in module next nil not or redo rescue retry return self super then true undef unless until when while yield require attr_reader attr_accessor",
    lit: "true false nil",
    line: ["#"]
  }),
  sql: lang({
    kw:
      "select from where insert into values update set delete create table drop alter add column primary key foreign references join inner left right outer cross on group by order having limit offset as distinct union all case when then else end and or not null is like in between exists count sum avg min max",
    lit: "true false null",
    line: ["--"],
    block: [["/*", "*/"]],
    ci: true
  }),
  shell: lang({
    kw:
      "if then else elif fi for while until do done case esac function return exit export local readonly declare set unset source echo printf cd pwd test",
    lit: "true false",
    line: ["#"],
    vars: true
  }),
  json: lang({
    kw: "",
    lit: "true false null",
    line: ["//"],
    block: [["/*", "*/"]],
    quotes: ['"']
  }),
  yaml: lang({
    kw: "",
    lit: "true false null yes no on off",
    line: ["#"],
    quotes: ['"', "'"]
  }),
  toml: lang({
    kw: "",
    lit: "true false",
    line: ["#"],
    quotes: ['"', "'"]
  }),
  html: lang({
    mode: "html",
    block: [["<!--", "-->"]]
  }),
  css: lang({
    mode: "css",
    kw: "",
    line: [],
    block: [["/*", "*/"]],
    quotes: ['"', "'"]
  })
}

/** 常见别名 → 规范名 */
const ALIAS = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  python3: "python",
  rb: "ruby",
  sh: "shell",
  bash: "shell",
  zsh: "shell",
  console: "shell",
  ps1: "shell",
  powershell: "shell",
  bat: "shell",
  cmd: "shell",
  cpp: "cpp",
  "c++": "cpp",
  cxx: "cpp",
  "c#": "csharp",
  cs: "csharp",
  kt: "kotlin",
  rs: "rust",
  golang: "go",
  yml: "yaml",
  html: "html",
  xml: "html",
  svg: "html",
  vue: "html",
  htm: "html",
  md: "markdown",
  mysql: "sql",
  pgsql: "sql",
  postgres: "sql",
  sqlite: "sql",
  jsonc: "json",
  scss: "css",
  less: "css",
  styl: "css",
  ini: "toml",
  conf: "toml",
  properties: "toml",
  env: "toml"
}

/** 认不出的语言：给一套最通用的规则，至少让字符串和注释有颜色 */
const GENERIC = lang({ line: ["//"], block: [["/*", "*/"]] })

// 缓存 key 要用到语言名；顺便给每个配置挂一个稳定的 tag
for (const name of Object.keys(LANGS)) LANGS[name].tag = name
GENERIC.tag = "generic"

export function resolveLang(info) {
  const name = String(info || "")
    .trim()
    .split(/[\s{]/)[0]
    .toLowerCase()
  if (!name) return null
  return LANGS[ALIAS[name] || name] || GENERIC
}

// ---------- 扫描 ----------

// 必须带 ^：下面都是拿 text.slice(i) 去 exec，锚不住就会从后面的单词开始匹配，
// 结果颜色块整体错位（比如 `. print_r` 被当成一个函数名）
const RE_IDENT = /^[A-Za-z_][A-Za-z0-9_]*/
const RE_NUMBER = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?)/

/** 从 i 开始扫一个字符串，返回结束位置（不含引号；未闭合就吃到行尾） */
function scanString(text, i, quote) {
  const n = text.length
  let j = i + 1
  while (j < n) {
    const c = text[j]
    if (c === "\\") {
      j += 2
      continue
    }
    if (c === quote) return j + 1
    j++
  }
  return n
}

/** HTML：标签名、属性名、属性值、注释 */
function tokenizeHtml(text, state, collect, out) {
  const n = text.length
  let i = 0
  let block = state?.block || null

  while (i < n) {
    if (block === "-->") {
      const end = text.indexOf("-->", i)
      if (collect) out.push([i, end < 0 ? n : end + 3, "com"])
      if (end < 0) break
      i = end + 3
      block = null
      continue
    }

    if (text.startsWith("<!--", i)) {
      const end = text.indexOf("-->", i + 4)
      if (end < 0) {
        if (collect) out.push([i, n, "com"])
        block = "-->"
        break
      }
      if (collect) out.push([i, end + 3, "com"])
      i = end + 3
      continue
    }

    if (text[i] !== "<") {
      i++
      continue
    }

    // <tag / </tag
    let j = i + 1
    if (text[j] === "/") j++
    const tag = RE_IDENT.exec(text.slice(j))
    if (!tag) {
      i++
      continue
    }
    if (collect) out.push([j, j + tag[0].length, "tag"])
    j += tag[0].length

    // 属性
    while (j < n && text[j] !== ">") {
      if (text[j] === '"' || text[j] === "'") {
        const end = scanString(text, j, text[j])
        if (collect) out.push([j, end, "str"])
        j = end
        continue
      }
      const attr = RE_IDENT.exec(text.slice(j))
      if (attr) {
        if (collect) out.push([j, j + attr[0].length, "attr"])
        j += attr[0].length
        continue
      }
      j++
    }
    if (j < n) j++
    i = j
  }

  return block
}

/** CSS：属性名、颜色值、字符串、注释 */
function tokenizeCss(text, state, collect, out) {
  const n = text.length
  let i = 0
  let block = state?.block || null

  while (i < n) {
    if (block) {
      const end = text.indexOf(block, i)
      if (collect) out.push([i, end < 0 ? n : end + block.length, "com"])
      if (end < 0) break
      i = end + block.length
      block = null
      continue
    }
    const c = text[i]

    if (text.startsWith("/*", i)) {
      const end = text.indexOf("*/", i + 2)
      if (end < 0) {
        if (collect) out.push([i, n, "com"])
        block = "*/"
        break
      }
      if (collect) out.push([i, end + 2, "com"])
      i = end + 2
      continue
    }
    if (c === '"' || c === "'") {
      const end = scanString(text, i, c)
      if (collect) out.push([i, end, "str"])
      i = end
      continue
    }
    if (c === "#" && /[0-9a-fA-F]{3,8}/.test(text.slice(i + 1, i + 9))) {
      const m = /^#[0-9a-fA-F]{3,8}/.exec(text.slice(i))
      if (collect) out.push([i, i + m[0].length, "num"])
      i += m[0].length
      continue
    }
    if (c >= "0" && c <= "9") {
      const m = RE_NUMBER.exec(text.slice(i))
      if (collect) out.push([i, i + m[0].length, "num"])
      i += m[0].length
      continue
    }
    const word = RE_IDENT.exec(text.slice(i))
    if (word) {
      // 后面紧跟冒号的是属性名（color: / margin-left:）
      const after = text.slice(i + word[0].length).match(/^[ \t]*:([ \t]*)(.)?/)
      if (after) {
        // 排除 .card:hover / a:hover 这种伪类：冒号前带 . # &，或者冒号后没空格直接接字母
        let prev = ""
        for (let k = i - 1; k >= 0 && !prev; k--) if (text[k] !== " ") prev = text[k]
        const pseudo = prev === "." || prev === "#" || prev === "&" || (after[1].length === 0 && /[A-Za-z]/.test(after[2] || ""))
        if (!pseudo && collect) out.push([i, i + word[0].length, "key"])
      }
      i += word[0].length
      continue
    }
    i++
  }

  return block
}

/**
 * 扫一行代码。
 * @param {string} text 行文本
 * @param {object|null} cfg resolveLang() 的结果
 * @param {object} state 上一行留下的状态（块注释）
 * @param {boolean} collect 是否收集 token（不可见的行只关心状态）
 * @returns {{tokens: Array<[number, number, string]>, state: object}}
 */
export function highlightLine(text, cfg, state, collect = true) {
  const out = []
  if (!text) return { tokens: out, state: state || { block: null } }
  if (!cfg) return { tokens: out, state: state || { block: null } }

  if (cfg.mode === "html") {
    const block = tokenizeHtml(text, state, collect, out)
    return { tokens: out, state: { block } }
  }
  if (cfg.mode === "css") {
    const block = tokenizeCss(text, state, collect, out)
    return { tokens: out, state: { block } }
  }

  const n = text.length
  let i = 0
  let block = state?.block || null

  while (i < n) {
    if (block) {
      const end = text.indexOf(block, i)
      if (end < 0) {
        if (collect) out.push([i, n, "com"])
        break
      }
      if (collect) out.push([i, end + block.length, "com"])
      i = end + block.length
      block = null
      continue
    }

    const c = text[i]
    if (c === " " || c === "\t") {
      i++
      continue
    }

    // 行注释
    let lineMark = null
    for (const mark of cfg.line) {
      if (text.startsWith(mark, i)) {
        lineMark = mark
        break
      }
    }
    if (lineMark) {
      if (collect) out.push([i, n, "com"])
      break
    }

    // 块注释
    let blockPair = null
    for (const pair of cfg.block) {
      if (text.startsWith(pair[0], i)) {
        blockPair = pair
        break
      }
    }
    if (blockPair) {
      const end = text.indexOf(blockPair[1], i + blockPair[0].length)
      if (end < 0) {
        if (collect) out.push([i, n, "com"])
        block = blockPair[1]
        break
      }
      if (collect) out.push([i, end + blockPair[1].length, "com"])
      i = end + blockPair[1].length
      continue
    }

    // 字符串
    if (cfg.quotes.includes(c)) {
      const end = scanString(text, i, c)
      if (collect) out.push([i, end, "str"])
      i = end
      continue
    }

    // 数字
    if (c >= "0" && c <= "9") {
      const m = RE_NUMBER.exec(text.slice(i))
      if (collect) out.push([i, i + m[0].length, "num"])
      i += m[0].length
      continue
    }

    // $变量（PHP / Shell）
    if (cfg.vars && c === "$") {
      const m = /^\$[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i))
      const len = m ? m[0].length : 1
      if (collect) out.push([i, i + len, "var"])
      i += len
      continue
    }

    // 标识符 / 关键字 / 函数 / 类型
    const id = RE_IDENT.exec(text.slice(i))
    if (id) {
      const word = id[0]
      const key = cfg.ci ? word.toLowerCase() : word
      const end = i + word.length
      if (cfg.kw.has(key)) {
        if (collect) out.push([i, end, "kw"])
      } else if (cfg.lit.has(key)) {
        if (collect) out.push([i, end, "lit"])
      } else if (/^[ \t]*\(/.test(text.slice(end))) {
        if (collect) out.push([i, end, "fn"])
      } else if (/^[A-Z]/.test(word) && word.length > 1) {
        if (collect) out.push([i, end, "type"])
      }
      i = end
      continue
    }

    i++
  }

  return { tokens: out, state: { block } }
}

// 同一行反复重排（打字、滚动）没必要重新扫：按 语言 + 状态 + 文本 缓存
const cache = new Map()

export function highlightCached(text, cfg, state, collect = true) {
  const key = `${cfg ? cfg.tag : ""}\u0000${state?.block || ""}\u0000${text}`
  let hit = cache.get(key)
  if (!hit) {
    hit = highlightLine(text, cfg, state, true)
    if (cache.size > 4000) cache.clear()
    cache.set(key, hit)
  }
  // 不可见的行只关心块注释状态，token 就别往 Decoration 里塞了
  return collect ? hit : { tokens: [], state: hit.state }
}
