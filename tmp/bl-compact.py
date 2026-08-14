import io

path = "apps/web/src/styles.css"
with io.open(path, "r", encoding="utf-8", newline="") as f:
    text = f.read()

repl = [
    # toolbar padding 6 -> 5
    (".bl-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 6px 8px;",
     ".bl-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 5px 8px;"),
    # approval: 48 -> 40
    ("padding: 6px 12px;\n  min-height: 40px;",
     "padding: 5px 12px;\n  min-height: 38px;"),
    # panels: padding 12 14 -> 10 12, title margin 9 -> 7
    (".bl-panel {\n  padding: 12px 14px;",
     ".bl-panel {\n  padding: 10px 12px;"),
    (".bl-panel-title {\n  margin: 0 0 9px;",
     ".bl-panel-title {\n  margin: 0 0 7px;"),
    # inputs: 34 -> 32
    ("min-height: 34px;\n  border: 1px solid #cfdbea;\n  border-radius: 7px;\n  padding: 4px 10px;",
     "min-height: 32px;\n  border: 1px solid #cfdbea;\n  border-radius: 7px;\n  padding: 3px 9px;"),
    # doc-grid gap 8 -> 7
    (".bl-doc-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n}",
     ".bl-doc-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 7px;\n}"),
    # client balance margin-top 8 -> 6
    (".bl-client-balance {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 6px;\n  margin-top: 8px;\n}",
     ".bl-client-balance {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 6px;\n  margin-top: 6px;\n}"),
    # tab body: min-height 150 -> 138, padding 10 12 -> 9 12
    (".bl-tab-body {\n  min-height: 150px;\n  padding: 10px 12px;",
     ".bl-tab-body {\n  min-height: 138px;\n  padding: 9px 12px;"),
    # finance totals: 3 cols -> 4 cols, tighter chips
    (".bl-finance-totals {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 6px;\n}",
     ".bl-finance-totals {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 5px;\n}"),
    (".bl-finance-totals > div {\n  padding: 5px 8px;\n  border-radius: 7px;",
     ".bl-finance-totals > div {\n  padding: 4px 7px;\n  border-radius: 7px;"),
    # transform: min-height 44 -> 42
    (".bl-transform-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 14px;\n  padding: 6px 12px;\n  min-height: 44px;",
     ".bl-transform-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 14px;\n  padding: 5px 12px;\n  min-height: 42px;"),
    # lines head: min-height 48 -> 44
    (".bl-lines-head {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 6px 12px;\n  min-height: 48px;",
     ".bl-lines-head {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 5px 12px;\n  min-height: 44px;"),
    # summary: min-height 42 -> 40
    (".bl-summary {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 8px 14px;\n  min-height: 42px;",
     ".bl-summary {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 7px 14px;\n  min-height: 40px;"),
    # window gap 8 -> 7
    (".bl-window {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  height: 100vh;\n  max-height: 100vh;\n  padding: 10px;",
     ".bl-window {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  height: 100vh;\n  max-height: 100vh;\n  padding: 9px;"),
    # lines search height 36 -> 34
    ("padding: 0 10px;\n  height: 36px;\n}",
     "padding: 0 10px;\n  height: 34px;\n}"),
]

count = 0
for old, new in repl:
    if old in text:
        text = text.replace(old, new, 1)
        count += 1
    else:
        print("NOT FOUND:", old[:70].replace("\n", "\\n"))

with io.open(path, "w", encoding="utf-8", newline="") as f:
    f.write(text)
print("applied", count, "of", len(repl))
