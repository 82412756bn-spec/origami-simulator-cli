#!/usr/bin/env python3
"""opfinder-db-to-json — 把 OrigamiPieceFinder 的 .db 转成 piece-match 用的 candidates JSON

用法：
    python3 scripts/opfinder-db-to-json.py <opfinder db file> <out.json> [--limit N]

db 表结构（sqlite / SQLJet 兼容）：origami(id INTEGER PRIMARY KEY, prev INTEGER, data TEXT)
data = `v x y` 行（顶点）+ `n i1 i2 … in` 行（面）

输出：`[{"id":1,"prev":0,"data":"v ...\\nn ..."}, ...]` —— 可直接喂给
`origami piece-match <outline.json> --library out.json`。

（来源：OrigamiPieceFinder 1.0，作者 2026-12-26 授权可自由使用）
"""
import json
import sqlite3
import sys


def main():
    if len(sys.argv) < 3:
        print("usage: opfinder-db-to-json.py <db> <out.json> [--limit N]")
        sys.exit(2)
    db, out = sys.argv[1], sys.argv[2]
    limit = None
    if '--limit' in sys.argv:
        limit = int(sys.argv[sys.argv.index('--limit') + 1])

    con = sqlite3.connect('file:%s?mode=ro' % db, uri=True)
    cur = con.cursor()
    rows = []
    sql = 'select id, prev, data from origami order by id'
    if limit:
        sql += ' limit %d' % limit
    for rid, prev, data in cur.execute(sql):
        rows.append({'id': rid, 'prev': prev, 'data': data})
    con.close()

    with open(out, 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False)
    print('wrote %s (%d rows)' % (out, len(rows)))


if __name__ == '__main__':
    main()
