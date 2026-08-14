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


# tighter window gaps
rep(""".bl-window {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100vh;
  max-height: 100vh;
  padding: 8px;""",
    """.bl-window {
  display: flex;
  flex-direction: column;
  gap: 4px;
  height: 100vh;
  max-height: 100vh;
  padding: 6px;""")

# window head tighter
rep(""".bl-window-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 12px;""",
    """.bl-window-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 12px;""")

# toolbar tighter
rep("""  gap: 5px;
  padding: 5px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);""",
    """  gap: 4px;
  padding: 4px 7px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);""")

# approval tighter
rep("""  padding: 6px 10px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  flex: 0 0 auto;""",
    """  padding: 4px 10px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  flex: 0 0 auto;""")

# client info rows -> single compact line style
rep(""".bl-client-info {
  display: grid;
  gap: 2px;
  margin-bottom: 4px;
}

.bl-client-info > div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.72rem;
}

.bl-client-info span {
  color: #5a5f6d;
  flex: 0 0 auto;
}

.bl-client-info strong {
  color: #0f172a;
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}""",
    """.bl-client-info-line {
  display: flex;
  gap: 10px;
  font-size: 0.66rem;
  color: #5a5f6d;
  margin: 3px 0;
  white-space: nowrap;
  overflow: hidden;
}

.bl-client-info-line strong {
  color: #0f172a;
  font-weight: 600;
}

.bl-client-info-line span + span::before {
  content: "\\00b7";
  margin: 0 5px;
  color: #a8b3c2;
}""")

# balance boxes tighter
rep(""".bl-client-balance > div {
  padding: 3px 6px;
  border-radius: 6px;
  background: #f0f7ff;
  border: 1px solid #d5e5fb;
}""",
    """.bl-client-balance > div {
  padding: 2px 6px;
  border-radius: 6px;
  background: #f0f7ff;
  border: 1px solid #d5e5fb;
}""")

# client balance grid horizontal
rep(""".bl-client-balance {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}""",
    """.bl-client-balance {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}""")

# tab body tighter
rep(""".bl-tab-body {
  min-height: 46px;
  padding: 6px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 0 8px 8px 8px;
  flex: 0 0 auto;
  overflow: auto;
  max-height: 108px;
}""",
    """.bl-tab-body {
  min-height: 40px;
  padding: 4px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 0 8px 8px 8px;
  flex: 0 0 auto;
  overflow: auto;
  max-height: 86px;
}""")

# transform tighter
rep(""".bl-transform-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 8px;""",
    """.bl-transform-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 3px 8px;""")

# comment tighter
rep(""".bl-comment {
  flex: 0 0 auto;
}""",
    """.bl-comment {
  flex: 0 0 auto;
}

.bl-comment textarea {
  min-height: 24px;
}""")

# summary tighter
rep(""".bl-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 12px;""",
    """.bl-summary {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 12px;""")

# info grid cap reduced to give the table more room
rep(""".bl-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  flex: 0 0 auto;
  max-height: 34vh;
  overflow: auto;
}""",
    """.bl-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
  flex: 0 0 auto;
  max-height: 30vh;
  overflow: auto;
}""")

if was_crlf:
    css = css.replace("\n", "\r\n")
with io.open(path, "w", encoding="utf-8", newline="") as f:
    f.write(css)
print("compact2 applied OK")
