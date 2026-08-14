import io

path = "apps/web/src/styles.css"
with io.open(path, "r", encoding="utf-8", newline="") as f:
    raw = f.read()

# normalize to LF for matching, we will restore CRLF at the end
css = raw.replace("\r\n", "\n")
was_crlf = "\r\n" in raw


def rep(old, new):
    global css
    assert old in css, "NOT FOUND: " + old[:80]
    css = css.replace(old, new, 1)


rep("""  gap: 8px;
  height: 100vh;
  max-height: 100vh;
  padding: 10px;""",
    """  gap: 6px;
  height: 100vh;
  max-height: 100vh;
  padding: 8px;""")

rep("""  padding: 8px 14px;
  background: linear-gradient(180deg, #0b397e, #062a61);""",
    """  padding: 6px 12px;
  background: linear-gradient(180deg, #0b397e, #062a61);""")

rep("""  gap: 6px;
  padding: 7px 9px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);""",
    """  gap: 5px;
  padding: 5px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);""")

rep("""  min-height: 30px;
  padding: 0 12px;
  border: 1px solid #d3deed;
  border-radius: 6px;
  background: #f8fbff;
  color: #13345f;
  font-size: 0.8rem;""",
    """  min-height: 27px;
  padding: 0 10px;
  border: 1px solid #d3deed;
  border-radius: 6px;
  background: #f8fbff;
  color: #13345f;
  font-size: 0.78rem;""")

rep("""  padding: 8px 12px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  flex: 0 0 auto;""",
    """  padding: 6px 10px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  flex: 0 0 auto;""")

rep(""".bl-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  flex: 0 0 auto;
}""",
    """.bl-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  flex: 0 0 auto;
  max-height: 34vh;
  overflow: auto;
}""")

rep(""".bl-panel {
  padding: 8px 10px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  min-width: 0;
}""",
    """.bl-panel {
  padding: 6px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  min-width: 0;
}""")

rep(""".bl-panel-title {
  margin: 0 0 7px;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #075ff0;
}""",
    """.bl-panel-title {
  margin: 0 0 5px;
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #075ff0;
}""")

rep(""".bl-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bl-field > span {
  font-size: 0.7rem;""",
    """.bl-field {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.bl-field > span {
  font-size: 0.68rem;""")

rep(""".bl-field input,
.bl-field select,
.bl-field textarea {
  width: 100%;
  min-height: 28px;
  border: 1px solid #cfdbea;
  border-radius: 6px;
  padding: 4px 8px;
  background: #ffffff;
  font-size: 0.8rem;
  color: #0f172a;
  box-sizing: border-box;
}""",
    """.bl-field input,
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
}""")

rep(""".bl-client-name {
  margin: 5px 0 6px;
  font-size: 0.86rem;
  font-weight: 700;
  color: #13345f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}""",
    """.bl-client-name {
  margin: 3px 0 4px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #13345f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}""")

rep(""".bl-client-info {
  display: grid;
  gap: 2px;
  margin-bottom: 6px;
}""",
    """.bl-client-info {
  display: grid;
  gap: 2px;
  margin-bottom: 4px;
}""")

rep(""".bl-client-balance > div {
  padding: 5px 8px;
  border-radius: 6px;
  background: #f0f7ff;
  border: 1px solid #d5e5fb;
}""",
    """.bl-client-balance > div {
  padding: 3px 6px;
  border-radius: 6px;
  background: #f0f7ff;
  border: 1px solid #d5e5fb;
}""")

rep(""".bl-client-balance span {
  display: block;
  font-size: 0.66rem;
  color: #5a5f6d;
}

.bl-client-balance strong {
  display: block;
  margin-top: 2px;
  font-size: 0.84rem;
  color: #075ff0;
}""",
    """.bl-client-balance span {
  display: block;
  font-size: 0.62rem;
  color: #5a5f6d;
}

.bl-client-balance strong {
  display: block;
  margin-top: 1px;
  font-size: 0.78rem;
  color: #075ff0;
}""")

rep(""".bl-doc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}""",
    """.bl-doc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}""")

rep(""".bl-options {
  display: grid;
  gap: 4px;
  margin-top: 4px;
}""",
    """.bl-options {
  display: grid;
  gap: 3px;
  margin-top: 3px;
}""")

rep(""".bl-option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.72rem;
}""",
    """.bl-option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.7rem;
}""")

rep(""".bl-tab {
  min-height: 27px;
  padding: 0 12px;
  border: 1px solid #d3deed;
  border-radius: 6px 6px 0 0;
  background: #e3ecf7;
  color: #43536e;
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;
  border-bottom: 0;
}""",
    """.bl-tab {
  min-height: 24px;
  padding: 0 10px;
  border: 1px solid #d3deed;
  border-radius: 6px 6px 0 0;
  background: #e3ecf7;
  color: #43536e;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  border-bottom: 0;
}""")

rep(""".bl-tab-body {
  min-height: 64px;
  padding: 8px 10px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 0 8px 8px 8px;
  flex: 0 0 auto;
  overflow: auto;
  max-height: 148px;
}""",
    """.bl-tab-body {
  min-height: 46px;
  padding: 6px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 0 8px 8px 8px;
  flex: 0 0 auto;
  overflow: auto;
  max-height: 108px;
}""")

rep(""".bl-finance-totals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}

.bl-finance-totals > div {
  padding: 5px 8px;
  border-radius: 6px;
  background: #f8fbff;
  border: 1px solid #e3ebf6;
}

.bl-finance-totals span {
  display: block;
  font-size: 0.64rem;
  color: #7b8090;
}

.bl-finance-totals strong {
  display: block;
  margin-top: 2px;
  font-size: 0.8rem;
  color: #13345f;
}""",
    """.bl-finance-totals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}

.bl-finance-totals > div {
  padding: 3px 6px;
  border-radius: 6px;
  background: #f8fbff;
  border: 1px solid #e3ebf6;
}

.bl-finance-totals span {
  display: block;
  font-size: 0.6rem;
  color: #7b8090;
}

.bl-finance-totals strong {
  display: block;
  margin-top: 1px;
  font-size: 0.74rem;
  color: #13345f;
}""")

rep(""".bl-transform-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 10px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
}""",
    """.bl-transform-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 8px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
}""")

rep(""".bl-lines-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-bottom: 1px solid #d9e3f0;
  background: #f8fbff;
  flex: 0 0 auto;
}""",
    """.bl-lines-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-bottom: 1px solid #d9e3f0;
  background: #f8fbff;
  flex: 0 0 auto;
}""")

rep(""".bl-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
  box-shadow: 0 -2px 8px rgba(15, 23, 42, 0.04);
}""",
    """.bl-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 12px;
  background: #ffffff;
  border: 1px solid #d9e3f0;
  border-radius: 8px;
  flex: 0 0 auto;
  box-shadow: 0 -2px 8px rgba(15, 23, 42, 0.04);
}""")

rep(""".bl-lines-table thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  padding: 6px 8px;""",
    """.bl-lines-table thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  padding: 5px 8px;""")

rep(""".bl-lines-table td {
  padding: 4px 8px;
  border-bottom: 1px solid #edf2f9;
  vertical-align: middle;
  white-space: nowrap;
}""",
    """.bl-lines-table td {
  padding: 3px 6px;
  border-bottom: 1px solid #edf2f9;
  vertical-align: middle;
  white-space: nowrap;
}""")

if was_crlf:
    css = css.replace("\n", "\r\n")
with io.open(path, "w", encoding="utf-8", newline="") as f:
    f.write(css)
print("CSS compaction applied OK")
