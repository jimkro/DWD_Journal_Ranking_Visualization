import re
import json
from openpyxl import load_workbook

# 讀檔
wb = load_workbook("data/Journal_Statistics.xlsx", data_only=True)

# 轉換每一個期刊的年份資料
def parse_journal(ws):
    # 要放每一年的資料
    years = {}
    # 目前年份的所有資訊
    current = None

    # 一列一列讀這個分頁
    # min_row 從第三 row 開始讀 / max_col 讀到第十 col 就好
    # values_only 只拿格子裡面的值 不加的話會拿到格子上的各種資訊 (row col 上的位置 / 位在哪一個分頁)
    for row in ws.iter_rows(min_row=3, max_col=10, values_only=True):
        # 把這一列每一個值都對應上一個變數名稱
        year, total, tw, cn, c1, n1, c2, n2, c3, n3 = row

        if year is not None:
            # 先創好格子與基本資料 但 top1, 2, 3 先不放進去
            # 因為有可能有多格資訊 等等用 append 的方式塞進去
            current = {
                "total": int(total),
                "tw": int(tw),
                "top1": [],
                "top2": [],
                "top3": [],
            }
            years[str(int(year))] = current

        # 防呆機制 : 為了避免讀到年份之前有多的空白行出現
        if current is None:
            continue

        # 放入 top1, 2, 3 國家資訊 (包成 tuple 並再將三個包成 list 方便用 for 迴圈跑)
        for key, c, n in [("top1", c1, n1), ("top2", c2, n2), ("top3", c3, n3)]:
            if c:
                code = str(c).strip()
                current[key].append({"c": code, "n":int(n)})

    return years

# 轉換國家代碼為文字
# ws 傳進來為「國家代碼」分頁
def parse_countries(ws):
    countries = {}
    for code, en, zh in ws.iter_rows(min_row=2, max_col=3, values_only=True):
        if code:
            countries[code.strip()] = {"zh": zh.strip(), "en": en.strip()}
    return countries

# CCF 等級是寫死的資訊
CCF = {"TALG": "B", "Algorithmica": "B", "IC": "A", "JCSS": "B", "JACM": "A†", "SICOMP": "A"}

# 放每一本期刊資訊
journals = {}

# 跑每一個分頁 | name : 目前分頁名稱
for name in wb.sheetnames:
    # fullmatch(a, b) - b 需要完整符合 a 的規則
    # . : 任意字元 | + : 前面的東東有一個以上 → .+ : 任意字元 1 個以上 | (.+) : 第一個 group
    # \( \) : 字串上的左右括號
    # \d : 一個數字 | {4} : 前面的東東有四個 → \d{4} : 剛好 4 個數字 | (\d{4}) : 第二個 group
    m = re.fullmatch(r"(.+)\((\d{4})\)", name)
    if not m:
        continue

    # group(0) : TALG(2005) | group(1) : TALG | group(2) : 2005
    abbr, founded = m.group(1), int(m.group(2))

    ws = wb[name]
    # sub(a, b, c) - 在 c 字串裡找出符合 a 規則的部分，把那部分換成 b
    # \s : 空格
    # * : 前面的東東有 0 個以上 → .* : 任意字元 0 個以上
    # $ : 字串結尾
    # \s*\(.*\)$ : 字串結尾是不是 [空格] + "(" + [0 個以上的字元] + ")"
    full = re.sub(r"\s*\(.*\)$", "", ws["A1"].value.strip())

    # 打包這本期刊的全部資訊
    journals[abbr] = {
        "full": full,
        "founded": founded,
        "ccf": CCF[abbr],
        "years": parse_journal(ws),
    }

# 包裝成 json 格式
data = {
    "countries": parse_countries(wb["國名代碼"]),
    "journals": journals,
}

# 打開檔案 不存在就自動建立 - w : 寫入模式 會自動覆蓋
with open("data/data.json", "w", encoding="utf-8") as f:
    # .dump() 把 Python 資料倒進 json 裡面
    # ensure_ascii=False 直接顯示文字不要轉成 ASCII
    # indent 控制縮排幾個空格 沒設定就一長條 「 =2 」 的話會換行 並且會往內縮兩格
    json.dump(data, f, ensure_ascii=False, indent=2)

print("Finish")