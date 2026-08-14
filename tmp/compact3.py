import io

path = "apps/web/src/styles.css"
with io.open(path, "r", encoding="utf-8", newline="") as f:
    raw = f.read()

css = raw.replace("\r\n", "\n")
was_crlf = "\r\n" in raw


def rep(old, new):
    global css
    assert old in css, "NOT FOUND: " + old[:80]
    css = css.replace(old, new, 1)


# 3-column doc/livraison field grids
rep(""".bl-doc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}""",
    """.bl-doc-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}""")

# don't stretch panels to the tallest
rep(""".bl-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
  flex: 0 0 auto;
  max-height: 30vh;
  overflow: auto;
}""",
    """.bl-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
  flex: 0 0 auto;
  max-height: 30vh;
  overflow: auto;
  align-items: start;
}""")

# tighter field inputs in the BL panels
rep(""".bl-field input,
.bl-field select,
.bl-field textarea {
  width: 100%;
  min-height: 25px;
  border: 1px solid #cfdbea;
  border-radius: 6px;
  padding: 3px 7px;
  background: #ffffff;
  font-size: 0.78rem;
  color: #0f172a;
  box-sizing: border-box;
}""",
    """.bl-field input,
.bl-field select,
.bl-field textarea {
  width: 100%;
  min-height: 24px;
  border: 1px solid #cfdbea;
  border-radius: 6px;
  padding: 2px 7px;
  background: #ffffff;
  font-size: 0.76rem;
  color: #0f172a;
  box-sizing: border-box;
}""")

if was_crlf:
    css = css.replace("\n", "\r\n")
with io.open(path, "w", encoding="utf-8", newline="") as f:
    f.write(css)
print("compact3 applied OK")
